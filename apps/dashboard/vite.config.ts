import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	],
	server: {
		// The dashboard reads the design files straight from these two workspace packages.
		fs: { allow: ['../../docs', '../../hardware'] }
	},
	test: {
		include: ['src/**/*.test.ts']
	}
});
