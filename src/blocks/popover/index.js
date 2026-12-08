import { registerBlockType } from '@wordpress/blocks';
import { __ } from '@wordpress/i18n';
import { addFilter } from '@wordpress/hooks';

import { withSpacingUIDirection } from '../../js/editor/hooks/dimensions/spacing-ui-direction';

import icon from './icon';
import edit from './edit';
import save from './save';

import './style.scss';
import './index.scss';

registerBlockType( 'unitone/popover', {
	icon: {
		src: icon,
	},
	template: [
		[
			'unitone/popover-trigger',
			{ lock: { move: true, remove: true } },
			[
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
		],
		[
			'unitone/popover-content',
			{ lock: { move: true, remove: true } },
			[ [ 'unitone/popover-dialog', {}, [ [ 'core/paragraph' ] ] ] ],
		],
	],
	edit,
	save,
} );

addFilter(
	'editor.BlockListBlock',
	'unitone/popover/spacing-ui-direction',
	withSpacingUIDirection( 'unitone/popover', ( { attributes } ) => ( {
		gap: [ 'left', 'right' ].includes( attributes.placement )
			? 'horizontal'
			: 'vertical',
	} ) ),
	11
);
