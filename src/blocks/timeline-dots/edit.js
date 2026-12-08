import clsx from 'clsx';

import {
	ButtonBlockAppender,
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	store as blockEditorStore,
	withColors,
	__experimentalColorGradientSettingsDropdown as ColorGradientSettingsDropdown,
	__experimentalUseMultipleOriginColorsAndGradients as useMultipleOriginColorsAndGradients,
} from '@wordpress/block-editor';

import {
	__experimentalToolsPanel as ToolsPanel,
	__experimentalToolsPanelItem as ToolsPanelItem,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOptionIcon as ToggleGroupControlOptionIcon,
	__experimentalUnitControl as UnitControl,
	__experimentalUseCustomUnits as useCustomUnits,
} from '@wordpress/components';

import { useSelect, useDispatch } from '@wordpress/data';
import { useEffect, memo, useCallback } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import {
	normalizeForToggleGroupControl,
	normalizeForUnitControl,
	useToolsPanelDropdownMenuProps,
} from '../../js/editor/hooks/utils';

import { getPresetCssVarFromSlug } from '../../js/utils/preset';

import iconDotMain from './icons/dot-main';
import iconDotSubMain from './icons/dot-sub-main';
import iconSubDotMain from './icons/sub-dot-main';

import metadata from './block.json';

const MemoizedButtonBlockAppender = memo( ButtonBlockAppender );

function Edit( {
	attributes,
	setAttributes,
	clientId,
	dotColor,
	setDotColor,
	lineColor,
	setLineColor,
} ) {
	const {
		rows,
		columnLayout,
		dotSize,
		lineWidth,
		allowedBlocks,
		templateLock,
	} = attributes;

	const innerBlocks = useSelect(
		( select ) => select( blockEditorStore ).getBlocks( clientId ),
		[ clientId ]
	);
	const innerBlocksLength = innerBlocks.length;
	const hasInnerBlocks = !! innerBlocksLength;

	useEffect( () => {
		setAttributes( { rows: String( innerBlocksLength ) } );
	}, [ innerBlocksLength ] );

	const { updateBlockAttributes, __unstableMarkNextChangeAsNotPersistent } =
		useDispatch( blockEditorStore );

	useEffect( () => {
		const hideAside = 'dot-main' === columnLayout;
		const asideColumnIds = innerBlocks
			.map( ( row ) => row.innerBlocks[ 0 ] )
			.filter(
				( column ) =>
					column?.name === 'unitone/timeline-dots-column' &&
					column.attributes.nonentity !== hideAside
			)
			.map( ( column ) => column.clientId );

		if ( asideColumnIds.length ) {
			// The layout determines this saved attribute, so it needs no undo step.
			__unstableMarkNextChangeAsNotPersistent( { history: 'ignore' } );
			updateBlockAttributes( asideColumnIds, { nonentity: hideAside } );
		}
	}, [
		columnLayout,
		innerBlocks,
		__unstableMarkNextChangeAsNotPersistent,
		updateBlockAttributes,
	] );

	const blockProps = useBlockProps( {
		className: clsx( 'unitone-timeline-dots', {
			[ `unitone-timeline-dots--column-layout:${ columnLayout }` ]:
				!! columnLayout,
		} ),
		style: {
			'--unitone--timeline-dots-rows': rows,
			'--unitone--dot-size': dotSize || undefined,
			'--unitone--line-width': lineWidth || undefined,
			'--unitone--dot-color': dotColor?.slug
				? getPresetCssVarFromSlug( 'color', dotColor?.slug )
				: dotColor?.color,
			'--unitone--line-color': lineColor?.slug
				? getPresetCssVarFromSlug( 'color', lineColor?.slug )
				: lineColor?.color,
		},
	} );

	const renderAppender = useCallback(
		() => <MemoizedButtonBlockAppender rootClientId={ clientId } />,
		[ clientId ]
	);

	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		templateLock,
		allowedBlocks,
		renderAppender: hasInnerBlocks ? undefined : renderAppender,
	} );

	const dropdownMenuProps = useToolsPanelDropdownMenuProps();
	const multipleOriginColorsAndGradients =
		useMultipleOriginColorsAndGradients();

	const units = useCustomUnits( {
		availableUnits: [ 'px', 'em', 'rem' ],
	} );

	return (
		<>
			<InspectorControls>
				<ToolsPanel
					label={ __( 'Settings', 'unitone' ) }
					dropdownMenuProps={ dropdownMenuProps }
				>
					<ToolsPanelItem
						hasValue={ () =>
							columnLayout !==
							metadata.attributes.columnLayout.default
						}
						isShownByDefault
						label={ __( 'Column layout', 'unitone' ) }
						onDeselect={ () =>
							setAttributes( {
								columnLayout:
									metadata.attributes.columnLayout.default,
							} )
						}
					>
						<ToggleGroupControl
							__nextHasNoMarginBottom
							label={ __( 'Column layout', 'unitone' ) }
							value={ normalizeForToggleGroupControl(
								columnLayout
							) }
							isBlock
							onChange={ ( value ) =>
								setAttributes( {
									columnLayout:
										normalizeForToggleGroupControl( value ),
								} )
							}
						>
							<ToggleGroupControlOptionIcon
								value="dot-sub-main"
								label={ __( 'Dot - Sub - Main', 'unitone' ) }
								icon={ iconDotSubMain }
							/>
							<ToggleGroupControlOptionIcon
								value="sub-dot-main"
								label={ __( 'Sub - Dot - Main', 'unitone' ) }
								icon={ iconSubDotMain }
							/>
							<ToggleGroupControlOptionIcon
								value="dot-main"
								label={ __( 'Dot - Main', 'unitone' ) }
								icon={ iconDotMain }
							/>
						</ToggleGroupControl>
					</ToolsPanelItem>

					<ToolsPanelItem
						hasValue={ () =>
							dotSize !== metadata.attributes.dotSize.default
						}
						isShownByDefault
						label={ __( 'Dot size', 'unitone' ) }
						onDeselect={ () =>
							setAttributes( {
								dotSize: metadata.attributes.dotSize.default,
							} )
						}
					>
						<UnitControl
							label={ __( 'Dot size', 'unitone' ) }
							value={ normalizeForUnitControl( dotSize ) }
							units={ units }
							onChange={ ( value ) =>
								setAttributes( {
									dotSize: normalizeForUnitControl( value ),
								} )
							}
						/>
					</ToolsPanelItem>

					<ToolsPanelItem
						hasValue={ () =>
							lineWidth !== metadata.attributes.lineWidth.default
						}
						isShownByDefault
						label={ __( 'Line width', 'unitone' ) }
						onDeselect={ () =>
							setAttributes( {
								lineWidth:
									metadata.attributes.lineWidth.default,
							} )
						}
					>
						<UnitControl
							label={ __( 'Line width', 'unitone' ) }
							value={ normalizeForUnitControl( lineWidth ) }
							units={ units }
							onChange={ ( value ) =>
								setAttributes( {
									lineWidth: normalizeForUnitControl( value ),
								} )
							}
						/>
					</ToolsPanelItem>
				</ToolsPanel>
			</InspectorControls>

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
						{
							label: __( 'Line color', 'unitone' ),
							colorValue: lineColor.color,
							onColorChange: setLineColor,
							resetAllFilter: () => ( {
								lineColor: undefined,
								customLineColor: undefined,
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

			<div { ...innerBlocksProps } />
		</>
	);
}

export default withColors( {
	dotColor: 'background-color',
	lineColor: 'background-color',
} )( Edit );
