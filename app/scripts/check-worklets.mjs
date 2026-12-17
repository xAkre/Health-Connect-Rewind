import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("..", import.meta.url));
const dirs = ["src/story", "src/story/slides", "src/story/cards"];
const files = dirs.flatMap((dir) =>
	readdirSync(join(root, dir))
		.filter((name) => name.endsWith(".ts"))
		.map((name) => join(root, dir, name)),
);
const config = ts.getParsedCommandLineOfConfigFile(
	join(root, "tsconfig.json"),
	{},
	{ ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} },
);
const program = ts.createProgram(files, config.options);
const checker = program.getTypeChecker();
const problems = [];

function isWorklet(fn) {
	const body = fn.body;

	if (!body || !ts.isBlock(body)) {
		return false;
	}

	const first = body.statements[0];

	return (
		first !== undefined &&
		ts.isExpressionStatement(first) &&
		ts.isStringLiteral(first.expression) &&
		first.expression.text === "worklet"
	);
}

function isFunction(node) {
	return (
		ts.isFunctionDeclaration(node) ||
		ts.isFunctionExpression(node) ||
		ts.isArrowFunction(node) ||
		ts.isMethodDeclaration(node)
	);
}

function topLevel(node) {
	let current = node;

	while (current.parent && !ts.isSourceFile(current.parent)) {
		current = current.parent;
	}

	return current.parent ? current : null;
}

function declaredFunction(declaration) {
	if (ts.isFunctionDeclaration(declaration)) {
		return declaration;
	}

	if (
		ts.isVariableDeclaration(declaration) &&
		declaration.initializer &&
		isFunction(declaration.initializer)
	) {
		return declaration.initializer;
	}

	return null;
}

function where(source, node) {
	const { line } = source.getLineAndCharacterOfPosition(node.getStart());

	return `${relative(root, source.fileName)}:${line + 1}`;
}

function checkWorklet(source, fn) {
	const owner = topLevel(fn);

	if (!owner) {
		return;
	}

	const visit = (node) => {
		if (ts.isIdentifier(node) && !isPropertyName(node)) {
			const symbol = checker.getSymbolAtLocation(node);
			const declaration = symbol?.declarations?.[0];

			if (declaration && declaration.getSourceFile() === source) {
				const home = topLevel(declaration);
				const local = isInside(declaration, fn);

				if (home && !local && home !== owner) {
					if (home.getStart() > owner.getStart()) {
						problems.push(
							`${where(source, node)} ${node.text} is used in a worklet before it is defined (${where(source, home)})`,
						);
					}

					const target = declaredFunction(declaration);
					const called =
						ts.isCallExpression(node.parent) &&
						node.parent.expression === node;

					if (target && called && !isWorklet(target)) {
						problems.push(
							`${where(source, node)} ${node.text} is called from a worklet but is not a worklet`,
						);
					}
				}
			}
		}

		ts.forEachChild(node, visit);
	};

	ts.forEachChild(fn.body, visit);
}

function isPropertyName(node) {
	const parent = node.parent;

	return (
		(ts.isPropertyAccessExpression(parent) && parent.name === node) ||
		(ts.isPropertyAssignment(parent) && parent.name === node) ||
		(ts.isPropertySignature(parent) && parent.name === node) ||
		ts.isTypeReferenceNode(parent) ||
		ts.isQualifiedName(parent)
	);
}

function isInside(node, ancestor) {
	let current = node;

	while (current) {
		if (current === ancestor) {
			return true;
		}

		current = current.parent;
	}

	return false;
}

for (const file of files) {
	const source = program.getSourceFile(file);

	if (!source) {
		continue;
	}

	const visit = (node) => {
		if (isFunction(node) && isWorklet(node)) {
			checkWorklet(source, node);
		}

		ts.forEachChild(node, visit);
	};

	visit(source);
}

if (problems.length) {
	console.log([...new Set(problems)].join("\n"));
	process.exit(1);
}

console.log(`Checked worklets in ${files.length} files.`);
