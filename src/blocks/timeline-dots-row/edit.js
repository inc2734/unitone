import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	withColors,
	__experimentalColorGradientSettingsDropdown as ColorGradientSettingsDropdown,
	__experimentalUseMultipleOriginColorsAndGradients as useMultipleOriginColorsAndGradients,
} from '@wordpress/block-editor';

import { __ } from '@wordpress/i18n';

import { getPresetCssVarFromSlug } from '../../js/utils/preset';

function Edit( { attributes, clientId, dotColor, setDotColor } ) {
	const { allowedBlocks, templateLock } = attributes;

	const blockProps = useBlockProps( {
		className: 'unitone-timeline-dots-row',
		style: {
			'--unitone--dot-color': dotColor?.slug
				? getPresetCssVarFromSlug( 'color', dotColor?.slug )
				: dotColor?.color,
		},
	} );

	const innerBlocksProps = useInnerBlocksProps(
		{
			className: 'unitone-timeline-dots-row__columns',
		},
		{
			templateLock,
			allowedBlocks,
			renderAppender: false,
		}
	);

	const multipleOriginColorsAndGradients =
		useMultipleOriginColorsAndGradients();

	return (
		<>
			<InspectorControls group="color">
				<ColorGradientSettingsDropdown
					__experimentalIsRenderedInSidebar
					settings={ [
						{
							label: __( 'Dot color', 'unitone' ),
							colorValue: dotColor.color,
							onColorChange: setDotColor,
							resetAllFilter: () => ( {
								dotColor: undefined,
								customDotColor: undefined,
							} ),
							clearable: true,
						},
					] }
					panelId={ clientId }
					{ ...multipleOriginColorsAndGradients }
					gradients={ [] }
					disableCustomGradients
				/>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="unitone-timeline-dots-row__dot" />
				<div { ...innerBlocksProps } />
			</div>
		</>
	);
}

export default withColors( {
	dotColor: 'background-color',
} )( Edit );
