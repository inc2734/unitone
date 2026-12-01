<?php
/**
 * Run with `wp eval-file tests/ogp-cleanup.php` on an isolated WordPress site using unitone.
 *
 * @package unitone
 */

( static function () {
	$assert = static function ( $condition, $message ) {
		if ( ! $condition ) {
			throw new RuntimeException( $message ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- CLI assertion output.
		}
	};
	$assert( function_exists( 'unitone_delete_old_generated_ogp_image' ), 'Activate unitone before running this test.' );

	$fixture_id  = wp_generate_uuid4();
	$old_user_id = get_current_user_id();
	$user_id     = wp_insert_user(
		array(
			'user_login' => 'ogp-test-' . $fixture_id,
			'user_pass'  => wp_generate_password(),
			'role'       => 'administrator',
		)
	);
	$assert( ! is_wp_error( $user_id ), 'Could not create the fixture user.' );
	wp_set_current_user( $user_id );

	$meta_key    = 'unitone-ogp-image-id';
	$posts       = array();
	$attachments = array();
	$failures    = array();

	$create_post = static function () use ( &$posts, $assert ) {
		$post_id = wp_insert_post(
			array(
				'post_title'  => 'OGP cleanup fixture',
				'post_status' => 'publish',
			),
			true
		);
		$assert( ! is_wp_error( $post_id ), 'Could not create the fixture post.' );
		$posts[] = $post_id;
		return $post_id;
	};

	$create_image = static function ( $post_id, $title, $filename = null ) use ( &$attachments, $fixture_id, $assert ) {
		$attachment_id = wp_insert_attachment(
			array(
				'post_title'     => $title,
				'post_mime_type' => 'image/png',
			),
			$fixture_id . '/' . ( $filename ?? $title . '.png' ),
			$post_id,
			true
		);
		$assert( ! is_wp_error( $attachment_id ), 'Could not create the fixture attachment.' );
		$attachments[] = $attachment_id;
		return $attachment_id;
	};

	$save = static function ( $post_id, $params ) use ( $assert ) {
		$request = new WP_REST_Request( 'POST', '/wp/v2/posts/' . $post_id );
		$request->set_body_params( $params );
		$response = rest_get_server()->dispatch( $request );
		$assert( 200 === $response->get_status(), 'REST post update failed.' );
	};

	try {
		foreach ( array( 're-save an older selection', 'switch to an older selection' ) as $index => $scenario ) {
			$post_id  = $create_post();
			$prefix   = 'unitone-generated-ogp-image-' . $post_id . '-';
			$older    = $create_image( $post_id, $prefix . '100' );
			$newer    = $create_image( $post_id, $prefix . '200', $prefix . '200-1.png' );
			$unused   = $create_image( $post_id, $prefix . '50' );
			$other_id = $create_post();
			$shared   = $create_image( $post_id, $prefix . '30' );
			$featured = $create_image( $post_id, $prefix . '40' );
			$manual   = $create_image( $post_id, $prefix . '10', 'manual.png' );
			$foreign  = $create_image( $other_id, $prefix . '20' );
			$moved    = $create_image( $post_id, 'unitone-generated-ogp-image-' . $other_id . '-20' );
			$non_ogp  = $create_image( $post_id, 'unitone-generated-featured-image-' . $post_id . '-20' );
			$latest   = $create_image( $post_id, $prefix . '300' );

			update_post_meta( $other_id, $meta_key, $shared );
			update_post_meta( $other_id, '_thumbnail_id', $featured );
			update_post_meta( $post_id, $meta_key, 0 === $index ? $older : $newer );

			try {
				$params = 0 === $index ? array( 'title' => 'Re-saved fixture' ) : array( 'meta' => array( $meta_key => $older ) );
				$save( $post_id, $params );
				$assert( (int) get_post_meta( $post_id, $meta_key, true ) === $older, 'The saved selection should point to the older image.' );
				$assert( (bool) get_post( $older ), 'The older selected attachment was deleted.' );
				$assert( ! get_post( $newer ) && ! get_post( $unused ), 'Unused generated images should be deleted.' );

				foreach ( array( $latest, $manual, $foreign, $moved, $non_ogp, $shared, $featured ) as $image_id ) {
					$assert( (bool) get_post( $image_id ), 'A retained attachment was deleted.' );
				}

				$save( $post_id, array( 'meta' => array( $meta_key => $latest ) ) );
				$assert( (int) get_post_meta( $post_id, $meta_key, true ) === $latest && get_post( $latest ), 'The image selected during the update should remain.' );
				$assert( ! get_post( $older ), 'The previously selected image should be deleted once unused.' );

				$save( $post_id, array( 'meta' => array( $meta_key => $manual ) ) );
				$assert( (int) get_post_meta( $post_id, $meta_key, true ) === $manual && get_post( $manual ), 'A manual selection should remain.' );

				$unused = $create_image( $post_id, $prefix . '150' );
				$latest = $create_image( $post_id, $prefix . '400' );
				$save( $post_id, array( 'meta' => array( $meta_key => null ) ) );
				$assert( ! metadata_exists( 'post', $post_id, $meta_key ), 'The OGP selection should be cleared.' );
				$assert( get_post( $latest ) && ! get_post( $unused ), 'Clearing the selection should keep the latest generated image and remove unused ones.' );
			} catch ( RuntimeException $exception ) {
				$failures[] = $scenario . ': ' . $exception->getMessage();
			}
		}
	} finally {
		foreach ( $attachments as $attachment_id ) {
			wp_delete_attachment( $attachment_id, true );
		}
		foreach ( $posts as $post_id ) {
			wp_delete_post( $post_id, true );
		}
		wp_set_current_user( $old_user_id );
		require_once ABSPATH . 'wp-admin/includes/user.php';
		wp_delete_user( $user_id );
	}

	$assert( ! $failures, implode( "\n", $failures ) );
	echo "OGP cleanup regression tests passed.\n";
} )();
