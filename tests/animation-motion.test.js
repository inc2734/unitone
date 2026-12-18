import initScrollAnimationFeatures from '../src/js/app/scroll-animation';

const originalMatchMedia = window.matchMedia;
const originalObserver = window.IntersectionObserver;
let mediaQuery;
let changeMotion;
let notify;

beforeEach( () => {
	jest.useFakeTimers();
	mediaQuery = {
		matches: true,
		addEventListener: jest.fn( ( _event, callback ) => {
			changeMotion = callback;
		} ),
	};
	window.matchMedia = jest.fn( () => mediaQuery );
	window.IntersectionObserver = jest.fn( ( callback ) => {
		notify = callback;
		return { observe: jest.fn(), unobserve: jest.fn() };
	} );
	document.body.innerHTML = `
		<div data-unitone-parallax="disable" data-unitone-parallax-speed="2" style="transform: rotate(5deg)">
			<img style="object-fit: cover; object-position: 20% 30%">
		</div>`;
} );

afterEach( () => {
	jest.restoreAllMocks();
	mediaQuery.matches = true;
	changeMotion?.();
	changeMotion = undefined;
	document.body.innerHTML = '';
	window.matchMedia = originalMatchMedia;
	window.IntersectionObserver = originalObserver;
	jest.useRealTimers();
} );

const target = () => document.querySelector( '[data-unitone-parallax]' );

it( 'shares scroll observers by effective margin and thresholds', () => {
	document.body.innerHTML = `
		<div data-unitone-scroll-animation="fade-in"></div>
		<div data-unitone-scroll-animation="fade-in" data-unitone-scroll-animation-root-margin="0px" data-unitone-scroll-animation-threshold="0.250"></div>
		<div data-unitone-scroll-animation="fade-in" data-unitone-scroll-animation-threshold="0.5, 0.25"></div>
		<div data-unitone-scroll-animation="fade-in" data-unitone-scroll-animation-threshold=".25,.5"></div>
		<div data-unitone-scroll-animation="fade-in" data-unitone-scroll-animation-root-margin="20px"></div>`;
	initScrollAnimationFeatures();

	const { calls, results } = window.IntersectionObserver.mock;
	expect( calls.map( ( [ , options ] ) => options ) ).toEqual( [
		{ rootMargin: '0px', threshold: [ 0.25 ] },
		{ rootMargin: '0px', threshold: [ 0.25, 0.5 ] },
		{ rootMargin: '20px', threshold: [ 0.25 ] },
	] );
	const [ a, b, c, d, e ] = document.body.children;
	expect( results[ 0 ].value.observe.mock.calls ).toEqual( [ [ a ], [ b ] ] );
	expect( results[ 1 ].value.observe.mock.calls ).toEqual( [ [ c ], [ d ] ] );
	expect( results[ 2 ].value.observe.mock.calls ).toEqual( [ [ e ] ] );
} );

it( 'fires intersecting targets once and keeps observing the others', () => {
	document.body.innerHTML = `
		<div data-unitone-scroll-animation="fade-in"></div>
		<div data-unitone-scroll-animation="fade-in-up"></div>
		<div data-unitone-scroll-animation="fade-in-down"></div>`;
	initScrollAnimationFeatures();

	const observer = window.IntersectionObserver.mock.results[ 0 ].value;
	const [ first, second, last ] = document.body.children;
	notify(
		[
			{ target: first, isIntersecting: true },
			{ target: second, isIntersecting: true },
			{ target: last, isIntersecting: false },
			{ target: first, isIntersecting: true },
		],
		observer
	);
	expect( first.dataset.unitoneScrollAnimation ).toBe( 'fade-in -fired' );
	expect( second.dataset.unitoneScrollAnimation ).toBe( 'fade-in-up -fired' );
	expect( last.dataset.unitoneScrollAnimation ).toBe( 'fade-in-down' );
	expect( observer.unobserve ).toHaveBeenCalledWith( first );
	expect( observer.unobserve ).toHaveBeenCalledWith( second );
	expect( observer.unobserve ).not.toHaveBeenCalledWith( last );

	notify( [ { target: last, isIntersecting: true } ], observer );
	expect( last.dataset.unitoneScrollAnimation ).toBe( 'fade-in-down -fired' );
	expect( observer.unobserve ).toHaveBeenCalledWith( last );
} );

const intersect = ( isIntersecting = true ) => {
	notify( [ { target: target(), isIntersecting } ] );
	jest.advanceTimersByTime( 20 );
};

it( 'keeps reduced-motion parallax visible without moving authored positions', () => {
	initScrollAnimationFeatures();
	expect( target().getAttribute( 'data-unitone-parallax' ) ).toBe( 'enable' );
	intersect();
	window.dispatchEvent( new window.Event( 'scroll' ) );
	jest.advanceTimersByTime( 20 );
	expect( target().style.transform ).toBe( 'rotate(5deg)' );
	expect( target().firstElementChild.style.objectPosition ).toBe( '20% 30%' );
	intersect( false );
	expect( target().getAttribute( 'data-unitone-parallax' ) ).toBe( 'enable' );
} );

it( 'restores a covered image position when reduced motion is enabled during viewing', () => {
	mediaQuery.matches = false;
	initScrollAnimationFeatures();
	intersect();
	expect( target().firstElementChild.style.objectPosition ).not.toBe(
		'20% 30%'
	);
	window.dispatchEvent( new window.Event( 'scroll' ) );
	mediaQuery.matches = true;
	changeMotion();
	jest.advanceTimersByTime( 20 );
	expect( target().firstElementChild.style.objectPosition ).toBe( '20% 30%' );
	expect( target().style.transform ).toBe( 'rotate(5deg)' );
	mediaQuery.matches = false;
	changeMotion();
	jest.advanceTimersByTime( 20 );
	expect( target().firstElementChild.style.objectPosition ).not.toBe(
		'20% 30%'
	);
} );

it( 'restores a translated block and cancels a pending scroll update', () => {
	target().innerHTML = '';
	mediaQuery.matches = false;
	initScrollAnimationFeatures();
	intersect();
	expect( target().style.transform ).toMatch( /^translate3d/ );
	window.dispatchEvent( new window.Event( 'scroll' ) );
	mediaQuery.matches = true;
	changeMotion();
	jest.advanceTimersByTime( 20 );
	expect( target().style.transform ).toBe( 'rotate(5deg)' );
} );

it( 'resumes only visible targets when reduced motion is disabled', () => {
	initScrollAnimationFeatures();
	intersect( false );
	mediaQuery.matches = false;
	changeMotion();
	jest.advanceTimersByTime( 20 );
	expect( target().getAttribute( 'data-unitone-parallax' ) ).toBe(
		'disable'
	);
	expect( target().firstElementChild.style.objectPosition ).toBe( '20% 30%' );
	intersect();
	expect( target().getAttribute( 'data-unitone-parallax' ) ).toBe( 'enable' );
	expect( target().firstElementChild.style.objectPosition ).not.toBe(
		'20% 30%'
	);
} );

it( 'measures all active blocks before writing positions and reuses settings on scroll', () => {
	mediaQuery.matches = false;
	const first = target();
	const second = first.cloneNode( true );
	document.body.appendChild( second );
	first.innerHTML = '';
	const readStyle = jest.spyOn( window, 'getComputedStyle' );
	const measure = jest.spyOn( second, 'getBoundingClientRect' );
	measure.mockImplementation( () => {
		expect( first.style.transform ).toBe( 'rotate(5deg)' );
		return { top: 0, height: 100 };
	} );
	initScrollAnimationFeatures();
	notify( [
		{ target: first, isIntersecting: true },
		{ target: second, isIntersecting: true },
	] );
	jest.advanceTimersByTime( 20 );
	expect( first.style.transform ).toMatch( /^translate3d/ );
	measure.mockReturnValue( { top: 10, height: 100 } );
	window.dispatchEvent( new window.Event( 'scroll' ) );
	jest.advanceTimersByTime( 20 );
	expect( measure ).toHaveBeenCalledTimes( 2 );
	expect( readStyle ).toHaveBeenCalledTimes( 1 );

	const write = jest.spyOn( second, 'setAttribute' );
	intersect( false );
	expect( write ).not.toHaveBeenCalled();
} );

it( 'refreshes speed and restores the previous positioning mode on resize and re-entry', () => {
	mediaQuery.matches = false;
	const block = target();
	const image = block.firstElementChild;
	jest.spyOn( block, 'getBoundingClientRect' ).mockReturnValue( {
		top: window.innerHeight / 2,
		height: 160,
	} );
	initScrollAnimationFeatures();
	intersect();
	expect( image.style.objectPosition ).toContain( '10px' );

	image.style.objectFit = 'contain';
	block.dataset.unitoneParallaxSpeed = '-4';
	window.dispatchEvent( new window.Event( 'resize' ) );
	jest.advanceTimersByTime( 20 );
	expect( image.style.objectPosition ).toBe( '20% 30%' );
	expect( block.style.transform ).toBe( 'translate3d(0, -20px, 0)' );

	intersect( false );
	image.style.objectFit = 'cover';
	intersect();
	expect( block.style.transform ).toBe( 'rotate(5deg)' );
	expect( image.style.objectPosition ).toContain( '-20px' );
} );

it( 'supports the legacy motion preference change listener', () => {
	delete mediaQuery.addEventListener;
	mediaQuery.addListener = jest.fn( ( callback ) => {
		changeMotion = callback;
	} );
	initScrollAnimationFeatures();
	expect( mediaQuery.addListener ).toHaveBeenCalledWith(
		expect.any( Function )
	);
} );
