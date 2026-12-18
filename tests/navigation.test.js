import initNavigation from '../src/js/app/navigation';

it( 'positions only expanded flyouts, including after nested scrolling', async () => {
	document.body.innerHTML = `
		<nav class="wp-block-navigation is-style-unitone-accordion is-vertical">
			<div class="wp-block-navigation__responsive-container">
				<ul class="wp-block-navigation__container">
					<li class="wp-block-navigation-item has-child open-on-click">
						<button aria-expanded="false"></button>
						<ul class="wp-block-navigation__submenu-container"></ul>
					</li>
					<li class="wp-block-navigation-item">
						<button aria-expanded="false"></button>
						<div class="unitone-mega-menu__container"></div>
					</li>
				</ul>
			</div>
		</nav>`;
	window.matchMedia = () => ( { matches: true, addEventListener() {} } );
	window.ResizeObserver = class {
		observe() {}
	};
	const frame = jest
		.spyOn( window, 'requestAnimationFrame' )
		.mockReturnValue( 1 );
	const [ item, mega ] = document.querySelectorAll( 'li' );
	const container = document.querySelector( 'div' );
	const scroll = () =>
		container.dispatchEvent( new window.Event( 'scroll' ) );
	const rect = { x: 10, y: 50, width: 90 };
	item.getBoundingClientRect = jest.fn( () => rect );
	mega.getBoundingClientRect = jest.fn( () => rect );

	initNavigation();
	scroll();
	expect( frame ).not.toHaveBeenCalled();
	expect( item.getBoundingClientRect ).not.toHaveBeenCalled();

	const button = item.firstElementChild;
	const style = item.lastElementChild.style;
	button.setAttribute( 'aria-expanded', 'true' );
	await Promise.resolve();
	expect( style.getPropertyValue( '--unitone--rect-top' ) ).toBe( '50px' );
	expect( style.getPropertyValue( '--unitone--rect-right' ) ).toBe( '100px' );

	rect.y = 20;
	scroll();
	window.dispatchEvent( new window.Event( 'resize' ) );
	expect( frame ).toHaveBeenCalledTimes( 1 );
	frame.mock.calls[ 0 ][ 0 ]();
	expect( style.getPropertyValue( '--unitone--rect-top' ) ).toBe( '20px' );
	expect( mega.getBoundingClientRect ).not.toHaveBeenCalled();

	button.setAttribute( 'aria-expanded', 'false' );
	mega.firstElementChild.setAttribute( 'aria-expanded', 'true' );
	await Promise.resolve();
	expect( item.getBoundingClientRect ).toHaveBeenCalledTimes( 2 );
	expect( mega.getBoundingClientRect ).toHaveBeenCalledTimes( 1 );

	container.classList.add( 'is-menu-open' );
	await Promise.resolve();
	scroll();
	expect( frame ).toHaveBeenCalledTimes( 1 );
	expect( mega.getBoundingClientRect ).toHaveBeenCalledTimes( 1 );

	container.classList.remove( 'is-menu-open' );
	await Promise.resolve();
	expect( mega.getBoundingClientRect ).toHaveBeenCalledTimes( 2 );
	mega.firstElementChild.setAttribute( 'aria-expanded', 'false' );
	await Promise.resolve();
	scroll();
	expect( frame ).toHaveBeenCalledTimes( 1 );
	frame.mockRestore();
} );
