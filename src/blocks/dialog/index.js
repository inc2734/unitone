import { registerBlockType } from '@wordpress/blocks';

import icon from './icon';
import edit from './edit';
import save from './save';
import transforms from './transforms';
import variations, { DIALOG_CONTENT_TEMPLATE } from './variations';

import './style.scss';
import './index.scss';

registerBlockType( 'unitone/dialog', {
	icon: {
		src: icon,
	},
	template: DIALOG_CONTENT_TEMPLATE,
	edit,
	save,
	transforms,
	variations,
} );
