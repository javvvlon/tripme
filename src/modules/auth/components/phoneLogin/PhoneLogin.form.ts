/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IAboutValues {
  firstName: string
  lastName: string
  email: string
}

export const useAboutForm = () => {
  const values = reactive<IAboutValues>({ firstName: '', lastName: '', email: '' })

  const validation = useValidation(values, {
    firstName: [required()],
    lastName: [required()],
    email: [email()],
  })

  return { values, ...validation }
}
