import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve as resolvePath } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const src = join(root, "src");
const shim = join(root, "scripts/render/skia.mjs");
const fontsPrefix = "@expo-google-fonts/";
const fontsScheme = "google-fonts:";

function isFile(path) {
	return existsSync(path) && statSync(path).isFile();
}

function pick(base) {
	const candidates = [
		base,
		`${base}.ts`,
		`${base}.tsx`,
		`${base}.js`,
		`${base}.mjs`,
		join(base, "index.ts"),
		join(base, "index.js"),
	];

	return candidates.find(isFile) ?? null;
}

function found(path) {
	return { url: pathToFileURL(path).href, shortCircuit: true };
}

export async function resolve(specifier, context, next) {
	if (specifier === "@shopify/react-native-skia") {
		return found(shim);
	}

	if (specifier.startsWith(fontsPrefix)) {
		return {
			url: `${fontsScheme}${specifier.slice(fontsPrefix.length)}`,
			shortCircuit: true,
		};
	}

	if (specifier.startsWith("@/")) {
		const path = pick(join(src, specifier.slice(2)));

		if (path) {
			return found(path);
		}
	}

	const relative = specifier.startsWith("./") || specifier.startsWith("../");

	if (relative && context.parentURL?.startsWith("file:")) {
		const base = resolvePath(
			dirname(fileURLToPath(context.parentURL)),
			specifier,
		);
		const path = pick(base);

		if (path) {
			return found(path);
		}
	}

	return next(specifier, context);
}

export async function load(url, context, next) {
	if (!url.startsWith(fontsScheme)) {
		return next(url, context);
	}

	const name = url.slice(fontsScheme.length);
	const dir = join(root, "node_modules/@expo-google-fonts", name);
	const lines = [];

	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (!entry.isDirectory()) {
			continue;
		}

		for (const file of readdirSync(join(dir, entry.name))) {
			if (file.endsWith(".ttf")) {
				const path = JSON.stringify(join(dir, entry.name, file));

				lines.push(`export const ${file.slice(0, -4)} = ${path};`);
			}
		}
	}

	return { format: "module", source: lines.join("\n"), shortCircuit: true };
}
