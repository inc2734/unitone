import initNavigationPointer from './navigation-pointer';

export default function initNavigation() {
	initNavigationPointer();

	const navigations = Array.from(
		document.querySelectorAll(
			'.wp-block-navigation:is(.is-style-unitone, .is-style-unitone-accordion).is-vertical'
		)
	);

	if ( ! navigations.length ) {
		return;
	}

	let rafId = 0;

	const items = navigations.flatMap( ( navigation ) =>
		Array.from(
			navigation.querySelectorAll(
				[
					'.wp-block-navigation__container > .wp-block-page-list > .wp-block-pages-list__item > .wp-block-navigation__submenu-container',
					'.wp-block-navigation__container > .wp-block-navigation-item > :is(.wp-block-navigation__submenu-container, .unitone-mega-menu__container)',
				].join( ',' )
			)
		).map( ( submenu ) => ( {
			submenu,
			anchor: submenu.parentElement,
		} ) )
	);

	if ( ! items.length ) {
		return;
	}

	let openItems = [];
	const hover = window.matchMedia( '(hover: hover)' );

	const updatePosition = ( { submenu, rect } ) => {
		const top = `${ rect.y }px`;
		const right = `${ rect.x + rect.width }px`;

		if ( submenu.style.getPropertyValue( '--unitone--rect-top' ) !== top ) {
			submenu.style.setProperty( '--unitone--rect-top', top );
		}

		if (
			submenu.style.getPropertyValue( '--unitone--rect-right' ) !== right
		) {
			submenu.style.setProperty( '--unitone--rect-right', right );
		}
	};

	const refresh = () => {
		rafId = 0;
		openItems
			.filter( ( { submenu } ) => submenu.isConnected )
			.map( ( { submenu, anchor } ) => ( {
				submenu,
				rect: anchor.getBoundingClientRect(),
			} ) )
			.forEach( updatePosition );
	};

	const scheduleRefresh = () => {
		if ( rafId || ! openItems.length ) {
			return;
		}

		rafId = window.requestAnimationFrame( refresh );
	};

	const syncOpenItems = () => {
		openItems = items.filter( ( { submenu, anchor } ) => {
			if ( anchor.closest( '.is-menu-open' ) ) {
				return false;
			}

			if ( submenu.matches( '[aria-expanded="true"] ~ *' ) ) {
				return true;
			}

			// Core CSS can reveal a submenu before the toggle changes.
			return (
				submenu.classList.contains(
					'wp-block-navigation__submenu-container'
				) &&
				anchor.matches( '.has-child:not(.open-on-click)' ) &&
				( ( hover.matches && anchor.matches( ':hover' ) ) ||
					anchor.matches(
						':not(.open-on-hover-click):focus-within'
					) )
			);
		} );

		// Position newly opened menus before the next paint, even inside a frame.
		window.cancelAnimationFrame( rafId );
		refresh();
	};

	// Capture scrolls from nested containers, including keyboard and touch scrolling.
	window.addEventListener( 'scroll', scheduleRefresh, true );
	window.addEventListener( 'resize', scheduleRefresh );
	hover.addEventListener( 'change', syncOpenItems );

	const resizeObserver = new window.ResizeObserver( scheduleRefresh );
	const observer = new window.MutationObserver( syncOpenItems );
	navigations.forEach( ( navigation ) => {
		resizeObserver.observe( navigation );
		navigation
			.querySelectorAll( '.wp-block-navigation__responsive-container' )
			.forEach( ( container ) => {
				observer.observe( container, { attributeFilter: [ 'class' ] } );
			} );
	} );

	items.forEach( ( { anchor } ) => {
		resizeObserver.observe( anchor );
		observer.observe( anchor, {
			subtree: true,
			attributeFilter: [ 'aria-expanded' ],
		} );
		if ( anchor.matches( '.has-child:not(.open-on-click)' ) ) {
			anchor.addEventListener( 'mouseenter', syncOpenItems );
			anchor.addEventListener( 'mouseleave', syncOpenItems );
			anchor.addEventListener( 'focusin', syncOpenItems );
			anchor.addEventListener( 'focusout', syncOpenItems );
		}
	} );

	syncOpenItems();
}
