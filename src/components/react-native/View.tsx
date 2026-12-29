import { pipe } from 'effect'
import * as React from 'react'
import { type Role, View as RawView } from 'react-native'
import type {
  AbsolutePositionProps,
  BorderWidthProps,
  FlexChildProps,
  FlexContainerProps,
  GapProps,
  MarginProps,
  PaddingProps,
  RoundProps,
} from 'src/components/types'
import type { Color } from 'src/utils/datatypes/Color'

export type ViewStyleProps = PaddingProps &
  MarginProps &
  BorderWidthProps &
  RoundProps &
  GapProps &
  FlexContainerProps &
  FlexChildProps &
  AbsolutePositionProps & {
    w?: number
    h?: number
    minW?: number
    minH?: number
    aspectRatio?: number
    overflow?: 'visible' | 'hidden'
    shadow?: number
    zIndex?: number
    bg?: Color
    borderColor?: Color
  }

export type ViewProps = ViewStyleProps & {
  onLayout?: () => void
  role?: Role
  pointerEvents?: 'auto' | 'box-none'
  children?: React.ReactNode
}

export const View = (props: ViewProps = {}) => {
  return (
    <RawView
      children={props.children}
      onLayout={props.onLayout}
      role={props.role}
      pointerEvents={props.pointerEvents}
      style={{
        padding: props?.p,
        paddingHorizontal: props?.px,
        paddingVertical: props?.py,
        paddingLeft: props?.pl,
        paddingRight: props?.pr,
        paddingTop: props?.pt,
        paddingBottom: props?.pb,
        margin: props?.m,
        marginHorizontal: props?.mx,
        marginVertical: props?.my,
        marginLeft: props?.ml,
        marginRight: props?.mr,
        marginTop: props?.mt,
        marginBottom: props?.mb,
        borderWidth: props?.borderWidth,
        borderLeftWidth: props?.borderWidthL ?? props?.borderWidthX,
        borderRightWidth: props?.borderWidthR ?? props?.borderWidthX,
        borderTopWidth: props?.borderWidthT ?? props?.borderWidthY,
        borderBottomWidth: props?.borderWidthB ?? props?.borderWidthY,
        borderRadius: props?.round,
        borderTopLeftRadius: props?.roundTL ?? props?.roundT ?? props?.roundL,
        borderTopRightRadius: props?.roundTR ?? props?.roundT ?? props?.roundR,
        borderBottomLeftRadius:
          props?.roundBL ?? props?.roundB ?? props?.roundL,
        borderBottomRightRadius:
          props?.roundBR ?? props?.roundB ?? props?.roundR,
        gap: props?.gap,
        rowGap: props?.gapX,
        columnGap: props?.gapY,
        width: props?.w,
        height: props?.h,
        minWidth: props?.minW,
        minHeight: props?.minH,
        aspectRatio: props?.aspectRatio,
        flex: props?.flex,
        flexGrow: props?.flexGrow,
        flexShrink: props?.flexShrink,
        flexDirection: props?.direction,
        backgroundColor: props?.bg?.toHex(),
        borderColor: props?.borderColor?.toHex(),
        justifyContent:
          props?.justify === 'start'
            ? 'flex-start'
            : props?.justify === 'end'
              ? 'flex-end'
              : props?.justify,
        alignItems:
          props?.align === 'start'
            ? 'flex-start'
            : props?.align === 'end'
              ? 'flex-end'
              : props?.align,
        alignSelf:
          props?.alignSelf === 'start'
            ? 'flex-start'
            : props?.alignSelf === 'end'
              ? 'flex-end'
              : props?.alignSelf,
        elevation: props?.shadow,
        ...pipe(
          props?.absolute
            ? { ...props.absolute, position: 'absolute' }
            : props?.absolute === false
              ? { position: 'relative' }
              : undefined,
        ),
        zIndex: props?.zIndex,
        overflow: props?.overflow,
      }}
    />
  )
}
