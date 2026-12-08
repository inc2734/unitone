import { registerBlockType } from '@wordpress/blocks';

import icon from './icon';
import edit from './edit';
import save from './save';
import deprecated from './deprecated';

import './style.scss';
import './index.scss';

registerBlockType( 'unitone/timeline-dots', {
	icon: {
		src: icon,
	},
	template: [
		[
			'unitone/timeline-dots-row',
			{},
			[
				[ 'unitone/timeline-dots-column', { type: 'aside' } ],
				[ 'unitone/timeline-dots-column', { type: 'main' } ],
			],
		],
	],
	edit,
	save,
	deprecated,
} );
