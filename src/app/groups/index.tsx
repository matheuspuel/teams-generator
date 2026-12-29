import { Array, Effect, flow, Match, pipe, Record } from 'effect'
import { router, Stack } from 'expo-router'
import { FlatList, Pressable, SafeAreaView, Txt, View } from 'src/components'
import { BannerAd } from 'src/components/custom/BannerAd'
import { HeaderToolbar } from 'src/components/custom/HeaderToolbar'
import { useTheme } from 'src/contexts/Theme'
import { Group } from 'src/datatypes'
import { extractGroupFromDocumentPicker } from 'src/export/group'
import { useActions, useSelector } from 'src/hooks/useSelector'
import { t } from 'src/i18n'
import { runtime } from 'src/runtime'
import { Alert } from 'src/services/Alert'
import { SplashScreen } from 'src/services/SplashScreen'
import { getModality } from 'src/slices/groups'
import type { Id } from 'src/utils/Entity'

export default function GroupListScreen() {
  const actions = useActions()
  const { colors } = useTheme()
  const groupsIds = useSelector(
    flow(
      s => s.groups,
      Record.values,
      Array.sort(Group.NameOrd),
      Array.map(_ => _.id),
    ),
  )
  return (
    <SafeAreaView
      flex={1}
      edges={['bottom', 'left', 'right']}
      onLayout={() =>
        SplashScreen.use(_ => _.hide()).pipe(runtime.runPromiseExit)
      }
    >
      <Stack.Title>{t('Groups')}</Stack.Title>
      <HeaderToolbar
        buttons={[
          {
            icon: 'add',
            label: t('New group'),
            onPress: () => router.navigate(`/groups/create`),
          },
        ]}
        menu={[
          {
            icon: 'download',
            label: t('Import group'),
            onPress: () =>
              extractGroupFromDocumentPicker().pipe(
                Effect.tap(_ => actions.importGroupData(_)),
                Effect.tap(() =>
                  Alert.alert({
                    type: 'success',
                    title: t('Success'),
                    message: t('Group imported'),
                  }),
                ),
                Effect.catchTags({
                  CanceledOperationError: () => Effect.void,
                  DocumentPickerError: () => Effect.void,
                }),
                Effect.catch(e =>
                  Alert.alert({
                    type: 'error',
                    title: t('Failed to import group'),
                    message: Match.valueTags(e, {
                      NewerVersionError: () => t('NewerVersionError'),
                      OldVersionError: () => t('OldVersionError'),
                      PlatformError: () => t('UnableToAccessFileError'),
                      SchemaError: () => t('InvalidFileError'),
                      FileTooLargeError: () => t('FileTooLargeError'),
                    }),
                  }),
                ),
                runtime.runPromiseExit,
              ),
          },
          {
            icon: 'sports',
            label: t('Edit modalities'),
            onPress: () => router.navigate(`/modalities`),
          },
        ]}
      />
      <FlatList
        data={groupsIds}
        keyExtractor={id => id}
        renderItem={id => <Item id={id} />}
        ListEmptyComponent={
          <View flex={1} justify="center">
            <Txt size={16} color={colors.gray.setOpacityFactor(0.625)}>
              {t('No groups registered')}
            </Txt>
          </View>
        }
        contentContainerStyle={{ flexGrow: 1, p: 8, gap: 8 }}
        initialNumToRender={16}
      />
      <BannerAd />
    </SafeAreaView>
  )
}

const Item = ({ id }: { id: Id }) => {
  const { colors } = useTheme()
  const group = useSelector(s =>
    pipe(
      s.groups[id] ?? null,
      g =>
        g && {
          name: g.name,
          modalityName: getModality(g.modality)(s)?.name ?? null,
        },
    ),
  )
  if (!group) return null
  const { name, modalityName } = group
  return (
    <Pressable
      onPress={() => router.navigate(`/groups/${id}`)}
      p={12}
      round={8}
      shadow={1}
      bg={colors.card}
    >
      <Txt
        numberOfLines={1}
        flex={1}
        align="left"
        weight={600}
        color={colors.text.secondary}
        size={10}
      >
        {modalityName ?? '-'}
      </Txt>
      <Txt numberOfLines={1} flex={1} align="left" weight={600} size={16}>
        {name}
      </Txt>
    </Pressable>
  )
}
