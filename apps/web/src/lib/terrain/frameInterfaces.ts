/** Dimensions of the existing, physically tested straight fork interface.
 * halfLength is the conservative planning envelope; the rounded blind
 * socket ends at noseTip + noseClearance, with room for spring flex. Planning never scales a connector. */
export const STRAIGHT_FRAME_INTERFACE={
 halfLength:27.5,tunnelWidth:7.8,catchLength:3.5,catchWidth:9.8,
 noseTip:22.5,noseClearance:.6,catchCenter:20.25,centerFromOuter:12.5,keyFromOuter:3.5,
};
export const MIN_CORNER_EXTENSION=Math.ceil(STRAIGHT_FRAME_INTERFACE.halfLength);
export const MIN_BLOCK_RAIL_LENGTH=2*MIN_CORNER_EXTENSION+4;
