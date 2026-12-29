import { Array, Option, Order, identity, pipe } from 'effect'
import { Stack, useLocalSearchParams } from 'expo-router'
import * as React from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ActivityIndicator,
  Row,
  SafeAreaView,
  ScrollView,
  Txt,
  TxtContext,
  View,
} from 'src/components'
import { useRuntime } from 'src/contexts/Runtime'
import { HeaderToolbar } from 'src/components/custom/HeaderToolbar'
import { useTheme } from 'src/contexts/Theme'
import { type Modality, Player, Position, Rating } from 'src/datatypes'
import { useActions, useSelector } from 'src/hooks/useSelector'
import { locale, t } from 'src/i18n'
import { getGroupModality } from 'src/slices/groups'
import type { Id } from 'src/utils/Entity'

export default function ResultScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: Id }>()
  const insets = useSafeAreaInsets()
  const actions = useActions()
  const runtime = useRuntime()
  const { colors } = useTheme()
  const result = useSelector(s => s.result)
  const modality = useSelector(s =>
    getGroupModality({ group: { id: groupId } })(s),
  )
  const isRatingVisible = useSelector(s => s.preferences.isRatingVisible)
  React.useEffect(() => {
    return () =>
      void actions.result.interruptGeneration().pipe(runtime.runPromiseExit)
  }, [])
  if (!modality) return null
  return (
    <SafeAreaView flex={1} edges={['left', 'right']}>
      <Stack.Title>{t('Result')}</Stack.Title>
      <HeaderToolbar
        buttons={[
          {
            icon: isRatingVisible ? 'visibility' : 'visibility-off',
            label: isRatingVisible ? t('Hide ratings') : t('Show ratings'),
            onPress: () => actions.preferences.isRatingVisible.update(_ => !_),
          },
          {
            icon: 'share',
            label: t('Share'),
            onPress: () =>
              actions
                .shareResult({ group: { id: groupId } }, t)
                .pipe(runtime.runPromiseExit),
          },
        ]}
      />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          gap: 8,
          p: 8,
          pb: 8 + insets.bottom,
        }}
      >
        {result._tag === 'Done' ? (
          result.teams.map((players, i) => (
            <TeamItem
              key={i.toString()}
              index={i}
              players={players}
              modality={modality}
              isRatingVisible={isRatingVisible}
            />
          ))
        ) : (
          <View flex={1} justify="center">
            <ActivityIndicator color={colors.primary} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const TeamItem = (props: {
  index: number
  players: Array<Player>
  modality: Modality
  isRatingVisible: boolean
}) => {
  const { colors } = useTheme()
  const title = `${t('Team')} ${props.index + 1}`
  const numPlayers = props.players.length
  const totalRating = Player.getRatingTotal(props.players)
  return (
    <View bg={colors.card} p={8} gap={8} round={8} shadow={1}>
      <Txt size={16} weight={600}>
        {title}
      </Txt>
      <View>
        <TxtContext align="left" color={colors.text.secondary} size={12}>
          <Txt align="left">{`${t('Number of players')}: `}</Txt>
          <Txt>{numPlayers.toString()}</Txt>
        </TxtContext>
        {props.isRatingVisible && (
          <>
            <TxtContext align="left" color={colors.text.secondary} size={12}>
              <Txt align="left">{`${t('Average rating')}: `}</Txt>
              <Txt>
                {numPlayers === 0
                  ? '-'
                  : (totalRating / numPlayers).toLocaleString(locale, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
              </Txt>
            </TxtContext>
            <TxtContext align="left" color={colors.text.secondary} size={12}>
              <Txt align="left">{`${t('Total rating')}: `}</Txt>
              <Txt>
                {totalRating.toLocaleString(locale, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </Txt>
            </TxtContext>
          </>
        )}
      </View>
      <View gap={4}>
        {pipe(
          props.players,
          Array.sortBy(
            Player.PositionOrd({ modality: props.modality }),
            Order.flip(Player.RatingOrd),
            Player.NameOrd,
          ),
          Array.map(p => (
            <PlayerItem
              key={p.id}
              player={p}
              modality={props.modality}
              isRatingVisible={props.isRatingVisible}
            />
          )),
        )}
      </View>
    </View>
  )
}

const PlayerItem = ({
  player: { name, positionAbbreviation, rating },
  modality,
  isRatingVisible,
}: {
  player: Player
  modality: Modality
  isRatingVisible: boolean
}) => (
  <Row>
    {isRatingVisible ? (
      <>
        <Txt weight={600}>{Rating.toString(rating)}</Txt>
        <Txt>{` - `}</Txt>
      </>
    ) : null}
    <Txt numberOfLines={1}>{name}</Txt>
    <Txt>{` (${pipe(
      identity<
        ReadonlyArray<Position.StaticPosition | Position.CustomPosition>
      >(modality.positions),
      Array.findFirst(_ => _.abbreviation === positionAbbreviation),
      Option.map(Position.toAbbreviationString),
      Option.getOrElse(() => '-'),
    )})`}</Txt>
  </Row>
)
