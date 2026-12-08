import { registerBlockType } from '@wordpress/blocks';

import icon from '../icon';
import edit from './edit';
import save from './save';

registerBlockType( 'unitone/dialog-content', {
	icon: {
		src: icon,
	},
	template: [
		[
			'unitone/decorator',
			{
				backgroundColor: 'unitone-background',
				textColor: 'unitone-text',
				unitone: {
					maxWidth: 'var(--wp--style--global--content-size)',
					maxHeight: '80vh',
					padding: '1s',
					overflow: 'auto',
				},
			},
		],
	],
	edit,
	save,
} );
