import { registerBlockType } from '@wordpress/blocks';

import icon from '../icon';
import edit from './edit';
import save from './save';

registerBlockType( 'unitone/popover-dialog', {
	icon: {
		src: icon,
	},
	template: [ [ 'core/paragraph' ] ],
	edit,
	save,
} );
