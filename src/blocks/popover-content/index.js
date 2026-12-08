import { registerBlockType } from '@wordpress/blocks';

import icon from '../icon';
import edit from './edit';
import save from './save';

registerBlockType( 'unitone/popover-content', {
	icon: {
		src: icon,
	},
	template: [ [ 'unitone/popover-dialog', {}, [ [ 'core/paragraph' ] ] ] ],
	edit,
	save,
} );
