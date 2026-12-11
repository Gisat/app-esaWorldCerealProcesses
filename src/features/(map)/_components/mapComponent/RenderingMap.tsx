'use client';

import styles from './map.module.css';
import React, { useMemo, useRef, useEffect } from 'react';
import { LayersList } from '@deck.gl/core';
import DeckGL from '@deck.gl/react';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import { faro, isInternalFaroOnGlobalObject } from '@grafana/faro-web-sdk';
import BackgroundLayersControl from '../mapBackgroundLayers/BackgroundLayersControl';
import { getBackgroundLayers } from '../mapBackgroundLayers/backgroundLayers.js';
import { useCartoApiKey } from '../mapBackgroundLayers/CartoApiKeyProvider.client';

/** Minimum gap between basemap tile-failure reports, in milliseconds. */
const TILE_ERROR_REPORT_INTERVAL_MS = 30_000;

/** Timestamp of the last tile-failure report; module-level so the throttle is page-wide. */
let lastTileErrorReportAt = 0;

/**
 * Reports a basemap tile failure to Faro at most once per interval, so an outage
 * that fails many tiles does not flood the collector. Falls back to
 * `console.error` when Faro is not initialized.
 *
 * @param {unknown} error - The tile loading error.
 */
const reportTileError = (error: unknown) => {
	if (!isInternalFaroOnGlobalObject()) {
		console.error(error);
		return;
	}

	const now = Date.now();
	if (now - lastTileErrorReportAt < TILE_ERROR_REPORT_INTERVAL_MS) {
		return;
	}
	lastTileErrorReportAt = now;
	faro.api.pushError(error instanceof Error ? error : new Error(String(error)));
};

/**
 * Interface for the RenderMapProps.
 */
export interface RenderMapProps {
	/** Reference to the map. */
	mapRef?: any;
	/** Custom base map layer. */
	customBaseMap?: TileLayer;
	/** Width of the map. */
	width?: string;
	/** Height of the map. */
	height?: string;
	/** List of layers to be rendered. */
	layer?: LayersList;
	/** Callback function for click events. */
	onClick?: (info: object) => void;
	/** Function to get the cursor style. */
	getCursor?: (info: object) => string;
	/** Callback function for hover events. */
	onHover?: (info: object) => void;
	/** Callback function for drag events. */
	onDrag?: (info: object) => void;
	/** Callback function for drag start events. */
	onStartDragging?: (info: object) => void;
	/** Callback function for drag stop events. */
	onStopDragging?: (info: object) => void;
	/** Callback function for view state change events. */
	onViewStateChange?: (info: object) => void;
	/** Boolean to disable controls. */
	disableControls?: boolean;
	/** Minimum zoom level allowed for the map viewport. */
	minZoom?: number;
	/** Initial view state of the map. */
	initialView: object | null;
	/** Key of the selected background layer. */
	backgroundLayer?: string | null;
	/** Function to set the background layer. */
	setBackgroundLayer?: React.Dispatch<React.SetStateAction<string | null>>;
}

/**
 * Rendered map with DeckGL tool used as a geospatial renderer.
 *
 * @param {RenderMapProps} props - The props for the RenderingMap component.
 * @returns {JSX.Element} The rendered map component.
 */
const RenderingMap: React.FC<RenderMapProps> = (props: RenderMapProps) => {
	// Internal ref to track DeckGL instance for cleanup
	const internalMapRef = useRef<any>(null);

	// Carto basemap API key provided by the server component (see CartoApiKeyProvider)
	const cartoApiKey = useCartoApiKey();
	const backgroundLayers = useMemo(() => getBackgroundLayers(cartoApiKey), [cartoApiKey]);

	// Use internal ref if no external ref provided, otherwise use external ref
	// This ensures we can always clean up the DeckGL instance
	const deckRef = props.mapRef || internalMapRef;

	// Cleanup WebGL context when component unmounts to prevent context leaks
	useEffect(() => {
		return () => {
			// Check both refs to ensure cleanup happens in all cases
			if (props.mapRef?.current) {
				props.mapRef.current.finalize();
			} else if (internalMapRef.current) {
				internalMapRef.current.finalize();
			}
		};
	}, [props.mapRef]);
	const tileLayer = useMemo(() => {
		const backgroundLayerKey = props.backgroundLayer || 'esri_WorldImagery';
		const backgroundLayer = backgroundLayers[backgroundLayerKey] ?? backgroundLayers.esri_WorldImagery;

		return new TileLayer({
			id: 'TileLayer',
			data: backgroundLayer.url,
			maxZoom: 17,
			minZoom: 0,
			tileSize: 256,
			onTileError: reportTileError,

			renderSubLayers: (props: any) => {
				const { boundingBox } = props.tile;

				return new BitmapLayer(props, {
					data: undefined,
					image: props.data,
					bounds: [boundingBox[0][0], boundingBox[0][1], boundingBox[1][0], boundingBox[1][1]],
				});
			},
		});
	}, [props.backgroundLayer, backgroundLayers]);

	const layers = [props.customBaseMap ? props.customBaseMap : tileLayer, props.layer].filter(
		(layer) => layer !== undefined
	);

	return (
		<section className={`${styles.mapRender}`}>
			<DeckGL
				ref={deckRef}
				initialViewState={props.initialView}
				layers={layers}
				controller={!props.disableControls ? ({ minZoom: props.minZoom } as any) : false}
				style={{
					position: 'relative',
					width: props.width,
					height: props.height,
				}}
				onClick={props.onClick}
				onHover={props.onHover}
				onDrag={props.onDrag}
				onDragStart={props.onStartDragging}
				onDragEnd={props.onStopDragging}
				onViewStateChange={props.onViewStateChange}
				getCursor={(info) => {
					return props.getCursor ? props.getCursor(info) : info.isDragging ? 'grabbing' : 'grab';
				}} // otherwise throws an error
			></DeckGL>
			{props.setBackgroundLayer ? (
				<BackgroundLayersControl
					backgroundLayer={props.backgroundLayer}
					setBackgroundLayer={props.setBackgroundLayer}
				/>
			) : null}
		</section>
	);
};

export default RenderingMap;
