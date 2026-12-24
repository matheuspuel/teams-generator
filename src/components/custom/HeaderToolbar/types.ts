export type ToolbarIcon =
  | 'add'
  | 'delete'
  | 'download'
  | 'edit'
  | 'more'
  | 'select-all'
  | 'share'
  | 'sort'
  | 'sports'
  | 'upload'
  | 'visibility'
  | 'visibility-off'

export type ToolbarAction = {
  icon: ToolbarIcon
  label: string
  onPress: () => void
}

export type HeaderToolbarProps = {
  buttons: ReadonlyArray<ToolbarAction>
  menu?: ReadonlyArray<ToolbarAction>
}
