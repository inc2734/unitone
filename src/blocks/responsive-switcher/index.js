import { registerBlockType } from '@wordpress/blocks';

import icon from './icon';
import edit from './edit';
import save from './save';
import deprecated from './deprecated';

import './style.scss';
import './index.scss';

registerBlockType( 'unitone/responsive-switcher', {
	icon: {
		src: icon,
	},
	template: [
		[ 'unitone/responsive-switcher-container', { viewport: 'desktop' } ],
		[ 'unitone/responsive-switcher-container', { viewport: 'mobile' } ],
	],
	edit,
	save,
	deprecated,
} );
