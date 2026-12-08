import { registerBlockType } from '@wordpress/blocks';

import icon from '../tabs/icon';
import edit from './edit';
import save from './save';

import './style.scss';

registerBlockType( 'unitone/tab-panel', {
	icon: {
		src: icon,
	},
	template: [
		[ 'unitone/text', { unitone: { maxWidth: '100%', gap: '-1' } } ],
	],
	edit,
	save,
} );
