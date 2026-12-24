import AddIcon from '@expo/material-symbols/add.xml'
import CheckBoxIcon from '@expo/material-symbols/check_box.xml'
import DeleteIcon from '@expo/material-symbols/delete.xml'
import DownloadIcon from '@expo/material-symbols/download.xml'
import EditIcon from '@expo/material-symbols/edit.xml'
import MoreVertIcon from '@expo/material-symbols/more_vert.xml'
import ShareIcon from '@expo/material-symbols/share.xml'
import SortIcon from '@expo/material-symbols/sort.xml'
import SportsSoccerIcon from '@expo/material-symbols/sports_soccer.xml'
import UploadIcon from '@expo/material-symbols/upload.xml'
import VisibilityIcon from '@expo/material-symbols/visibility.xml'
import VisibilityOffIcon from '@expo/material-symbols/visibility_off.xml'
import { Stack } from 'expo-router'
import type { ImageSourcePropType } from 'react-native'
import { t } from 'src/i18n'
import type { HeaderToolbarProps, ToolbarIcon } from './types'

const icons: Record<ToolbarIcon, ImageSourcePropType> = {
  add: AddIcon,
  delete: DeleteIcon,
  download: DownloadIcon,
  edit: EditIcon,
  more: MoreVertIcon,
  'select-all': CheckBoxIcon,
  share: ShareIcon,
  sort: SortIcon,
  sports: SportsSoccerIcon,
  upload: UploadIcon,
  visibility: VisibilityIcon,
  'visibility-off': VisibilityOffIcon,
}

export const HeaderToolbar = (props: HeaderToolbarProps) => (
  <Stack.Toolbar placement="right">
    {props.buttons.map((_, i) => (
      <Stack.Toolbar.Button
        key={i}
        onPress={_.onPress}
        icon={icons[_.icon]}
        accessibilityLabel={_.label}
      />
    ))}
    {props.menu && (
      <Stack.Toolbar.Menu
        icon={icons.more}
        accessibilityLabel={t('More options')}
      >
        {props.menu.map(_ => (
          <Stack.Toolbar.MenuAction
            key={_.label}
            onPress={_.onPress}
            icon={icons[_.icon]}
          >
            {_.label}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    )}
  </Stack.Toolbar>
)
