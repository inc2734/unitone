<?php
/**
 * @package unitone
 * @author inc2734
 * @license GPL-2.0+
 */

register_block_type(
	__DIR__,
	array(
		'render_callback' => 'render_block_unitone_responsive_image',
	)
);

/**
 * Renders the `unitone/responsive-image` block on the server.
 *
 * @param array $attributes Block attributes.
 * @param string $content The saved content.
 * @return string
 */
function render_block_unitone_responsive_image( $attributes, $content ) {
	// Saved sources are sorted by breakpoint and older blocks use max-width.
	$sources = array();
	foreach ( $attributes['sources'] ?? array() as $source ) {
		$breakpoint = $source['breakpoint'] ?? null;
		$url        = $source['url'] ?? null;
		if ( ! is_string( $url ) || ! is_numeric( $breakpoint ) || ! is_numeric( $source['id'] ?? null ) || 0 >= $source['id'] ) {
			continue;
		}

		$sources[ $url ][ "(width <= {$breakpoint}px)" ]   = $source;
		$sources[ $url ][ "(max-width: {$breakpoint}px)" ] = $source;
	}

	$stretch = in_array( $attributes['align'] ?? '', array( 'wide', 'full' ), true );
	$p       = new \WP_HTML_Tag_Processor( $content );

	while ( $p->next_tag() ) {
		if ( 'IMG' === $p->get_tag() ) {
			// Saved border classes can replace the attachment class used by WordPress.
			if ( ! empty( $attributes['id'] ) ) {
				$p->add_class( 'wp-image-' . $attributes['id'] );
			}
			break;
		}

		if ( 'SOURCE' !== $p->get_tag() ) {
			continue;
		}

		$url    = $p->get_attribute( 'srcset' );
		$source = $sources[ $url ][ $p->get_attribute( 'media' ) ] ?? null;
		if ( ! $source || wp_get_attachment_url( $source['id'] ) !== $url ) {
			continue;
		}

		$srcset = wp_get_attachment_image_srcset( $source['id'], 'full' );
		if ( ! $srcset ) {
			continue;
		}

		$width = (int) $p->get_attribute( 'width' );
		$sizes = ! $stretch && 0 < $width && $width < $source['breakpoint']
			? sprintf( '(max-width: %1$dpx) 100vw, %1$dpx', $width )
			: '100vw';

		$p->set_attribute( 'srcset', $srcset );
		$p->set_attribute( 'sizes', $sizes );
	}

	return $p->get_updated_html();
}
