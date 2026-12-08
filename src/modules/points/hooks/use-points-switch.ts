import { usePointsRepository } from '~/modules/points/repositories'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 *
 * Whether TripMe Points run at all (POINTS_ENABLED on the API, MAR-STD-002 §1.4). Off until the API says otherwise.
 */
export const usePointsSwitch = () => {
  const { status } = usePointsRepository()

  const { data } = useAsyncData('points:enabled', () => status().catch(() => false), {
    default: () => false,
    server: false,
  })

  return computed(() => data.value === true)
}
