import { registerBlockType } from '@wordpress/blocks';

import icon from './icon';
import edit from './edit';
import save from './save';

import './style.scss';
import './index.scss';

registerBlockType( 'unitone/tabs', {
	icon: {
		src: icon,
	},
	template: [
		[
			'unitone/tab-panel',
			{},
			[
				[
					'unitone/text',
					{ unitone: { maxWidth: '100%', gap: '-1' } },
				],
			],
		],
	],
	edit,
	save,
} );
