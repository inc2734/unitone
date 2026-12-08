module.exports = {
	preset: '@wordpress/jest-preset-default',
	transform: {
		'\\.[jt]sx?$': [
			'babel-jest',
			{ presets: [ '@wordpress/babel-preset-default' ] },
		],
	},
	// parse5 and its entities dependency are ESM-only.
	transformIgnorePatterns: [ '/node_modules/(?!parse5/|entities/)', '\\.pnp\\.[^\\/]+$' ],
};
