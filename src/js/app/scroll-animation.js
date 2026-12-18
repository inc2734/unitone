function fireScrollAnimations( entries, observer ) {
	entries.forEach( ( { target, isIntersecting } ) => {
		if ( ! isIntersecting ) {
			return;
		}

		observer.unobserve( target );
		const type = target.getAttribute( 'data-unitone-scroll-animation' );
		if ( ! type || type.split( /\s+/ ).includes( '-fired' ) ) {
			return;
		}

		target.setAttribute(
			'data-unitone-scroll-animation',
			`${ type } -fired`
		);
	} );
}

export default function initScrollAnimationFeatures() {
	const parallaxTargets = Array.from(
		document.querySelectorAll( '[data-unitone-parallax]' )
	);

	if ( parallaxTargets.length ) {
		const activeParallaxTargets = new Set();
		const mediaQuery = window.matchMedia(
			'(prefers-reduced-motion: reduce)'
		);
		const states = new WeakMap(
			parallaxTargets.map( ( target ) => [
				target,
				{
					target,
					needsRefresh: true,
					appliedCover: null,
					transform: target.style.transform,
					image:
						target.children.length === 1
							? target.children[ 0 ]
							: null,
					objectPosition:
						target.children[ 0 ]?.style.objectPosition || '',
				},
			] )
		);

		const refreshSettings = ( state ) => {
			const { target, image } = state;
			const speed = parseInt(
				target.getAttribute( 'data-unitone-parallax-speed' ) || 0,
				10
			);
			state.speedFactor = 0.125 * ( speed * 0.5 );
			state.covered =
				!! image &&
				'cover' === window.getComputedStyle( image ).objectFit;
			state.needsRefresh = false;
		};

		const restorePosition = ( state ) => {
			if ( state.appliedCover === null ) {
				return;
			}
			if ( state.appliedCover ) {
				state.image.style.objectPosition = state.objectPosition;
			} else {
				state.target.style.transform = state.transform;
			}
			state.appliedCover = null;
		};

		const updatePosition = ( state ) => {
			const { target, image, covered, translateY } = state;
			if ( state.appliedCover !== covered ) {
				restorePosition( state );
				state.appliedCover = covered;
			}
			if ( covered ) {
				image.style.objectPosition = `50% calc(50% + ${ translateY }px)`;
				return;
			}

			target.style.transform = `translate3d(0, ${ translateY }px, 0)`;
		};

		let scrollRafId = 0;
		let isListening = false;

		const runParallax = () => {
			scrollRafId = 0;
			if ( mediaQuery.matches || ! activeParallaxTargets.size ) {
				return;
			}

			const viewportHeight = Math.max(
				document.documentElement.clientHeight,
				window.innerHeight || 0
			);

			// Measure every target before invalidating styles.
			activeParallaxTargets.forEach( ( state ) => {
				if ( state.needsRefresh ) {
					refreshSettings( state );
				}
				const rect = state.target.getBoundingClientRect();
				const distance =
					rect.top + rect.height / 2 - viewportHeight / 2;
				state.translateY = distance * state.speedFactor;
			} );
			activeParallaxTargets.forEach( updatePosition );
		};

		const onScroll = () => {
			if ( scrollRafId ) {
				return;
			}

			scrollRafId = window.requestAnimationFrame( runParallax );
		};

		const onResize = () => {
			activeParallaxTargets.forEach( ( state ) => {
				state.needsRefresh = true;
			} );
			onScroll();
		};

		const startListeners = () => {
			if ( isListening ) {
				return;
			}

			isListening = true;
			window.addEventListener( 'scroll', onScroll, { passive: true } );
			window.addEventListener( 'resize', onResize, { passive: true } );
			document.addEventListener( 'touchmove', onScroll, {
				passive: true,
			} );
		};

		const stopListeners = () => {
			if ( ! isListening ) {
				return;
			}

			isListening = false;
			window.removeEventListener( 'scroll', onScroll );
			window.removeEventListener( 'resize', onResize );
			document.removeEventListener( 'touchmove', onScroll );
		};

		const syncListeners = () => {
			if ( mediaQuery.matches || ! activeParallaxTargets.size ) {
				stopListeners();
				window.cancelAnimationFrame( scrollRafId );
				scrollRafId = 0;
				return;
			}
			startListeners();
			onScroll();
		};

		const updateVisibility = ( state ) => {
			const value =
				mediaQuery.matches || activeParallaxTargets.has( state )
					? 'enable'
					: 'disable';
			if (
				state.target.getAttribute( 'data-unitone-parallax' ) !== value
			) {
				state.target.setAttribute( 'data-unitone-parallax', value );
			}
		};

		const updateParallaxState = () => {
			parallaxTargets.forEach( ( target ) => {
				const state = states.get( target );
				state.needsRefresh = true;
				if ( mediaQuery.matches ) {
					restorePosition( state );
				}
				updateVisibility( state );
			} );
			syncListeners();
		};

		const observer = new IntersectionObserver(
			( entries ) => {
				entries.forEach( ( entry ) => {
					const state = states.get( entry.target );
					if ( entry.isIntersecting ) {
						state.needsRefresh = true;
						activeParallaxTargets.add( state );
					} else {
						activeParallaxTargets.delete( state );
					}
					updateVisibility( state );
				} );
				syncListeners();
			},
			{
				rootMargin: '200px 0px',
			}
		);

		parallaxTargets.forEach( ( target ) => {
			observer.observe( target );
		} );
		updateParallaxState();
		if ( mediaQuery.addEventListener ) {
			mediaQuery.addEventListener( 'change', updateParallaxState );
		} else {
			mediaQuery.addListener( updateParallaxState );
		}
	}

	const scrollObservers = new Map();
	document
		.querySelectorAll( '[data-unitone-scroll-animation]' )
		.forEach( ( target ) => {
			const rootMargin =
				target.getAttribute(
					'data-unitone-scroll-animation-root-margin'
				) || '0px';
			const thresholdValue = target.getAttribute(
				'data-unitone-scroll-animation-threshold'
			);
			const threshold = thresholdValue
				? thresholdValue
						.split( ',' )
						.map( ( value ) => parseFloat( value ) )
						.sort( ( a, b ) => a - b )
				: [ 0.25 ];
			const key = `${ rootMargin }|${ threshold.join( ',' ) }`;

			let observer = scrollObservers.get( key );
			if ( ! observer ) {
				observer = new IntersectionObserver( fireScrollAnimations, {
					rootMargin,
					threshold,
				} );
				scrollObservers.set( key, observer );
			}

			observer.observe( target );
		} );
}
