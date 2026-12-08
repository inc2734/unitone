import { registerBlockType } from '@wordpress/blocks';
import { __ } from '@wordpress/i18n';

import icon from '../icon';
import edit from './edit';
import save from './save';

registerBlockType( 'unitone/popover-trigger', {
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
						text: __( 'Open popover', 'unitone' ),
						tagName: 'button',
					},
				],
			],
		],
	],
	edit,
	save,
} );
