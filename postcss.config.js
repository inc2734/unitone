module.exports = {
	plugins: [
		require( 'postcss-import' )(),
		require( 'autoprefixer' )( {
			cascade: false,
		} ),
		require( 'cssnano' )( {
			preset: require( 'cssnano/presets/default' ),
			// Keep the browser targets used by cssnano 9.
			browserslist: { query: 'defaults' },
			// cssnano 10 cannot disable longhand merging independently.
			disable: [ 'calc', 'convertValues', 'merge' ],
		} ),
	],
};
