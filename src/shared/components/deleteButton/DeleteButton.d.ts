/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IDeleteButtonProps {
  label: string
  busy?: boolean
  /** Why the record can't be deleted; greys the button out and becomes its tooltip. */
  blocked?: string
}

export interface IDeleteButtonEmits {
  click: []
}
