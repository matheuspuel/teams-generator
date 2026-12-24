import { Stack } from 'expo-router'
import * as React from 'react'
import { Modal, Pressable } from 'react-native'
import { MaterialIcons, Row, Txt, View } from 'src/components'
import type { IconProps } from 'src/components/icons/MaterialIcons'
import { useTheme } from 'src/contexts/Theme'
import { t } from 'src/i18n'
import type { HeaderToolbarProps, ToolbarAction, ToolbarIcon } from './types'

const HEADER_HEIGHT = 64

const icons: Record<ToolbarIcon, IconProps['name']> = {
  add: 'add',
  delete: 'delete',
  download: 'file-download',
  edit: 'edit',
  more: 'more-vert',
  'select-all': 'check-box',
  share: 'share',
  sort: 'sort',
  sports: 'sports-soccer',
  upload: 'file-upload',
  visibility: 'visibility',
  'visibility-off': 'visibility-off',
}

// Stack.Toolbar buttons and menus only render on Android and iOS
export const HeaderToolbar = (props: HeaderToolbarProps) => {
  const { colors } = useTheme()
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)
  return (
    <>
      <Stack.Toolbar placement="right" asChild>
        <Row pr={8}>
          {props.buttons.map((_, i) => (
            <ToolbarButton key={i} {..._} />
          ))}
          {props.menu && (
            <ToolbarButton
              icon="more"
              label={t('More options')}
              onPress={() => setIsMenuOpen(true)}
            />
          )}
        </Row>
      </Stack.Toolbar>
      {props.menu && (
        <Modal
          transparent
          visible={isMenuOpen}
          onRequestClose={() => setIsMenuOpen(false)}
        >
          <Pressable
            style={{
              flex: 1,
              alignItems: 'flex-end',
              paddingTop: HEADER_HEIGHT,
            }}
            onPress={() => setIsMenuOpen(false)}
          >
            <View role="menu" bg={colors.card} round={8} mx={8} minW={200}>
              {props.menu.map(_ => (
                <Pressable
                  key={_.label}
                  role="menuitem"
                  onPress={() => {
                    setIsMenuOpen(false)
                    _.onPress()
                  }}
                >
                  <Row p={12} gap={12} align="center">
                    <MaterialIcons name={icons[_.icon]} />
                    <Txt>{_.label}</Txt>
                  </Row>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>
      )}
    </>
  )
}

const ToolbarButton = (props: ToolbarAction) => {
  const { colors } = useTheme()
  return (
    <Pressable
      role="button"
      aria-label={props.label}
      onPress={props.onPress}
      style={{ padding: 8 }}
    >
      <MaterialIcons name={icons[props.icon]} color={colors.text.light} />
    </Pressable>
  )
}
