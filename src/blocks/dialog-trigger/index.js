import { registerBlockType } from '@wordpress/blocks';

import icon from '../icon';
import edit from './edit';
import save from './save';

registerBlockType( 'unitone/dialog-trigger', {
	icon: {
		src: icon,
	},
	template: [
		[
			'core/buttons',
			{},
			[
				[
					'core/button',
					{
						text: 'Open dialog',
						tagName: 'button',
					},
				],
			],
		],
	],
	edit,
	save,
} );
