<?php
/**
 * @package unitone
 * @author inc2734
 * @license GPL-2.0+
 */

use Unitone\App\Controller\Manager\Manager;

/**
 * Enqueue theme scripts and styles.
 */
function unitone_theme_scripts() {
	$asset = include get_theme_file_path( 'dist/js/app/app.asset.php' );
	wp_enqueue_script(
		'unitone/app',
		get_theme_file_uri( 'dist/js/app/app.js' ),
		$asset['dependencies'],
		filemtime( get_theme_file_path( 'dist/js/app/app.js' ) ),
		array(
			'strategy'  => 'defer',
			'in_footer' => false,
		)
	);

	wp_enqueue_style(
		'unitone',
		get_theme_file_uri( 'dist/css/app/app.css' ),
		array( 'wp-block-library' ),
		filemtime( get_theme_file_path( 'dist/css/app/app.css' ) )
	);

	$file = 'dist/css/app/global-styles.css';
	$path = get_theme_file_path( $file );
	$css  = is_readable( $path ) ? file_get_contents( $path ) : false; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents

	$registered = wp_register_style(
		'unitone-global-styles',
		false === $css ? get_theme_file_uri( $file ) : false,
		array( 'global-styles' ),
		is_file( $path ) ? filemtime( $path ) : false
	);
	wp_enqueue_style( 'unitone-global-styles' );

	if ( $registered && false !== $css ) {
		wp_add_inline_style( 'unitone-global-styles', $css );
	}
}
add_action( 'wp_enqueue_scripts', 'unitone_theme_scripts', 9 );

/**
 * Enqueue theme scripts for the block editor.
 */
function unitone_enqueue_block_editor_scripts() {
	$asset = include get_theme_file_path( 'dist/js/editor/editor.asset.php' );
	wp_enqueue_script(
		'unitone/editor',
		get_theme_file_uri( 'dist/js/editor/editor.js' ),
		$asset['dependencies'],
		filemtime( get_theme_file_path( 'dist/js/editor/editor.js' ) ),
		array(
			'strategy'  => 'defer',
			'in_footer' => false,
		)
	);

	wp_localize_script(
		'unitone/editor',
		'unitoneViewportMediaQueries',
		unitone_get_viewport_media_queries()
	);

	wp_set_script_translations( 'unitone/editor', 'unitone', get_template_directory() . '/languages' );

	foreach ( WP_Block_Type_Registry::get_instance()->get_all_registered() as $block_type => $block ) {
		if ( 0 === strpos( $block_type, 'unitone/' ) ) {
			$handle = str_replace( '/', '-', $block_type ) . '-editor-script';
			wp_set_script_translations( $handle, 'unitone', get_template_directory() . '/languages' );
		}
	}

	// @todo Deprecated.
	do_action( 'unitone_enqueue_block_editor_assets' );

	do_action( 'unitone_enqueue_block_editor_scripts' );
}
add_action( 'enqueue_block_editor_assets', 'unitone_enqueue_block_editor_scripts', 9 );

/**
 * Keep core JavaScript layout control labels distinct when their Japanese translations collide.
 *
 * @see https://github.com/inc2734/unitone/issues/863
 */
function unitone_fix_core_layout_control_labels() {
	wp_add_inline_script(
		'wp-block-editor',
		<<<'JS'
( function () {
	wp.hooks.addFilter(
		'i18n.gettext_default',
		'unitone/fix-core-layout-control-labels',
		( translation, text ) => {
			if (
				'配置' !== translation ||
				( 'Justification' !== text && 'Alignment' !== text )
			) {
				return translation;
			}

			const localeData = wp.i18n.getLocaleData( 'default' );
			if (
				'配置' !== localeData?.Justification?.[ 0 ] ||
				'配置' !== localeData?.Alignment?.[ 0 ]
			) {
				return translation;
			}

			return 'Justification' === text ? '配置（横方向）' : '配置（縦方向）';
		}
	);
} )();
JS,
		'before'
	);
}
add_action( 'enqueue_block_editor_assets', 'unitone_fix_core_layout_control_labels', 9 );

/**
 * Enqueue theme styles for the block editor.
 */
function unitone_enqueue_block_editor_styles() {
	if ( ! is_admin() ) {
		return;
	}

	wp_enqueue_style(
		'unitone',
		get_theme_file_uri( 'dist/css/editor/editor.css' ),
		array(),
		filemtime( get_theme_file_path( 'dist/css/editor/editor.css' ) )
	);

	$css = file_get_contents( get_theme_file_path( 'dist/css/app/editor-style.css' ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents

	wp_add_inline_style(
		'unitone',
		$css
	);

	do_action( 'unitone_enqueue_block_editor_styles' );
}
add_action( 'enqueue_block_assets', 'unitone_enqueue_block_editor_styles', 9 );

/**
 * Add CSS for global styles in the editor.
 *
 * @param array $editor_settings Default editor settings.
 * @return array
 */
function unitone_override_block_editor_global_styles( $editor_settings ) {
	if ( ! isset( $editor_settings['styles'] ) || ! is_array( $editor_settings['styles'] ) ) {
		$editor_settings['styles'] = array();
	}

	$editor_settings['styles'][] = array(
		'css'            => file_get_contents( get_theme_file_path( 'dist/css/app/global-styles.css' ) ), // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		'__unstableType' => 'theme',
		'isGlobalStyles' => false,
	);

	return $editor_settings;
}
add_filter( 'block_editor_settings_all', 'unitone_override_block_editor_global_styles' );

/**
 * Add global variables for block editor.
 */
foreach ( array( 'unitone_enqueue_block_editor_scripts', 'unitone_setup_enqueue_assets' ) as $hook ) {
	wp_localize_script(
		'wp-block-editor',
		'unitoneSettings',
		array(
			'uploadBaseUrl'  => wp_upload_dir()['baseurl'],
			'path'           => get_template_directory(),
			'url'            => get_template_directory_uri(),
			'halfLeading'    => Manager::get_setting( 'half-leading' ),
			'minHalfLeading' => Manager::get_setting( 'min-half-leading' ),
		)
	);
}

/**
 * Enqueue block styles.
 */
function unitone_enqueue_block_styles() {
	$styled_blocks = array(
		'core/archives'           => array(),
		'core/audio'              => array(),
		'core/button'             => array(),
		'core/categories'         => array(),
		'core/code'               => array(),
		'core/columns'            => array(),
		'core/comments'           => array(),
		'core/gallery'            => array(),
		'core/embed'              => array(),
		'core/image'              => array(),
		'core/latest-comments'    => array(),
		'core/latest-posts'       => array(),
		'core/list'               => array(),
		'core/navigation'         => array(),
		'core/post-comments-form' => array(),
		'core/post-template'      => array(),
		'core/post-terms'         => array(),
		'core/post-title'         => array(),
		'core/pullquote'          => array(),
		'core/query'              => array(),
		'core/quote'              => array(),
		'core/rss'                => array(),
		'core/search'             => array(),
		'core/separator'          => array(),
		'core/site-logo'          => array(),
		'core/site-title'         => array(),
		'core/social-links'       => array(),
		'core/table'              => array(),
		'core/tag-cloud'          => array(),
		'core/term-template'      => array(),
		'core/video'              => array(),
	);

	foreach ( $styled_blocks as $block_type => $block_type_args ) {
		wp_enqueue_block_style(
			$block_type,
			array_merge(
				array(
					'handle' => 'unitone/' . $block_type,
					'src'    => get_theme_file_uri( 'dist/css/wp-blocks/' . str_replace( 'core/', '', $block_type ) . '/style.css' ),
					'path'   => get_theme_file_path( 'dist/css/wp-blocks/' . str_replace( 'core/', '', $block_type ) . '/style.css' ),
					'ver'    => filemtime( get_theme_file_path( 'dist/css/wp-blocks/' . str_replace( 'core/', '', $block_type ) . '/style.css' ) ),
				),
				$block_type_args
			)
		);
	}
}
add_action( 'after_setup_theme', 'unitone_enqueue_block_styles' );

/**
 * Enqueue block assets.
 */
function unitone_enqueue_block_assets() {
	$link_color = \WP_Theme_JSON_Resolver::get_merged_data( 'theme' )->get_data()['styles']['elements']['link']['color']['text'] ?? '';
	wp_add_inline_style(
		'unitone-mega-menu-style',
		'.unitone-mega-menu__container :where(a:not(.wp-element-button)), .editor-styles-wrapper .unitone-mega-menu__container :where(a:not(.wp-element-button)) {color: ' . esc_html( $link_color ) . '}'
	);
}
add_action( 'enqueue_block_assets', 'unitone_enqueue_block_assets', 11 );
