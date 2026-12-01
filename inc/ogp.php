<?php
/**
 * @package unitone
 * @author inc2734
 * @license GPL-2.0+
 */

use Inc2734\WP_OGP;
use Unitone\App\Controller\Manager\Manager;

/**
 * Register meta.
 */
add_action(
	'init',
	function () {
		register_meta(
			'post',
			'unitone-ogp-image-id',
			array(
				'show_in_rest'  => true,
				'type'          => 'integer',
				'single'        => true,
				'auth_callback' => function () {
					return current_user_can( 'edit_posts' );
				},
			)
		);
	}
);

/**
 * Output OGP tags
 */
function unitone_output_ogp_tags() {
	if ( ! apply_filters( 'unitone_output_ogp_tags', Manager::get_setting( 'output-ogp-tags' ) ) ) {
		return;
	}

	$ogp = new WP_OGP\Bootstrap();

	$ogp_image_url = '';
	if ( is_singular() ) {
		$ogp_image_id = get_post_meta( get_the_ID(), 'unitone-ogp-image-id', true );
		if ( $ogp_image_id ) {
			$ogp_image_url = wp_get_attachment_url( $ogp_image_id );
		}
	}

	$og_title       = $ogp->get_title();
	$og_type        = $ogp->get_type();
	$og_url         = $ogp->get_url();
	$og_image       = $ogp_image_url ? $ogp_image_url : $ogp->get_image();
	$og_site_name   = $ogp->get_site_name();
	$og_description = $ogp->get_description();
	$og_locale      = $ogp->get_locale();

	$twitter_site = Manager::get_setting( 'twitter-site' );
	$twitter_site = 0 !== strpos( $twitter_site, '@' ) ? '@' . $twitter_site : $twitter_site;
	?>
	<?php if ( $og_title ) : ?>
		<meta property="og:title" content="<?php echo esc_attr( wp_strip_all_tags( $og_title ) ); ?>">
	<?php endif; ?>

	<?php if ( $og_type ) : ?>
		<meta property="og:type" content="<?php echo esc_attr( $og_type ); ?>">
	<?php endif; ?>

	<?php if ( $og_url ) : ?>
		<meta property="og:url" content="<?php echo esc_attr( $og_url ); ?>">
	<?php endif; ?>

	<?php if ( $og_image ) : ?>
		<meta property="og:image" content="<?php echo esc_attr( $og_image ); ?>">
	<?php endif; ?>

	<?php if ( $og_site_name ) : ?>
		<meta property="og:site_name" content="<?php echo esc_attr( $og_site_name ); ?>">
	<?php endif; ?>

	<?php if ( $og_description ) : ?>
		<meta property="og:description" content="<?php echo esc_attr( wp_strip_all_tags( $og_description ) ); ?>">
	<?php endif; ?>

	<?php if ( $og_locale ) : ?>
		<meta property="og:locale" content="<?php echo esc_attr( $og_locale ); ?>">
	<?php endif; ?>

	<meta name="twitter:card" content="summary_large_image">

	<?php if ( $twitter_site ) : ?>
		<meta name="twitter:site" content="<?php echo esc_attr( $twitter_site ); ?>">
	<?php endif; ?>
	<?php
}
add_action( 'wp_head', 'unitone_output_ogp_tags' );

/**
 * Delete old generated OGP images after the post's metadata has been saved.
 *
 * @param int $post_id Post ID.
 */
function unitone_delete_old_generated_ogp_image( $post_id ) {
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}

	$post = get_post( $post_id );
	if ( ! $post || in_array( $post->post_type, array( 'attachment', 'revision' ), true ) || in_array( $post->post_status, array( 'auto-draft', 'trash' ), true ) ) {
		return;
	}

	$attachments = get_children(
		array(
			'post_parent'    => $post_id,
			'post_type'      => 'attachment',
			'post_mime_type' => 'image/png',
		)
	);

	$title_pattern           = '/^unitone-generated-ogp-image-' . $post_id . '-\d+\z/';
	$generated_ogp_image_ids = array();
	foreach ( $attachments as $attachment ) {
		if ( ! preg_match( $title_pattern, $attachment->post_title ) ) {
			continue;
		}

		$file = get_attached_file( $attachment->ID, true );
		// WordPress can append a numeric suffix when the generated filename already exists.
		if ( $file && preg_match( '/^' . preg_quote( $attachment->post_title, '/' ) . '(?:-\d+)?\.png\z/', wp_basename( $file ) ) ) {
			$generated_ogp_image_ids[] = $attachment->ID;
		}
	}

	if ( count( $generated_ogp_image_ids ) < 2 ) {
		return;
	}

	$latest_id    = max( $generated_ogp_image_ids );
	$ogp_image_id = (int) get_post_meta( $post_id, 'unitone-ogp-image-id', true );
	$post_types   = array_values( get_post_types() );
	$post_status  = array_values( get_post_stati() );

	foreach ( $generated_ogp_image_ids as $attachment_id ) {
		if ( $latest_id === $attachment_id || $ogp_image_id === $attachment_id ) {
			continue;
		}

		// Media library selections can reference an attachment from any post.
		$references = get_posts(
			array(
				'post_type'     => $post_types,
				'post_status'   => $post_status,
				'fields'        => 'ids',
				'numberposts'   => 1,
				'cache_results' => false,
				'meta_query'    => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query -- Check only attachments eligible for deletion.
					'relation' => 'OR',
					array(
						'key'   => 'unitone-ogp-image-id',
						'value' => $attachment_id,
					),
					array(
						'key'   => '_thumbnail_id',
						'value' => $attachment_id,
					),
				),
			)
		);
		if ( ! $references ) {
			wp_delete_attachment( $attachment_id, false );
		}
	}
}
// The REST posts controller saves the incoming metadata after wp_insert_post.
add_action( 'wp_after_insert_post', 'unitone_delete_old_generated_ogp_image' );

/**
 * Add global variables.
 */
add_action(
	'unitone_enqueue_block_editor_scripts',
	function () {
		wp_localize_script(
			'unitone/editor',
			'unitoneOGP',
			array(
				'outputOGPTags' => Manager::get_setting( 'output-ogp-tags' ),
			)
		);
	}
);
