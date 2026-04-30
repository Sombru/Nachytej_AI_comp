import { defineConfig } from "vite";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
	build: {
		emptyOutDir: true,
		outDir: "dist",
		target: "es2017",
		rollupOptions: {
			input: {
				background: resolve(__dirname, "background.js"),
				content: resolve(__dirname, "content.js")
			},
			output: {
				entryFileNames: "[name].js"
			}
		}
	}
});
