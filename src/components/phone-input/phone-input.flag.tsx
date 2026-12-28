import type { FlagProps } from 'react-phone-number-input'
import flags from 'react-phone-number-input/flags'

/** Every country's flag weighs more than the field itself: PhoneInput loads this module on its own, once it is drawn. */
export default function PhoneInputFlag({ country, countryName }: FlagProps) {
  const Flag = flags[country]

  return Flag ? <Flag title={countryName} /> : null
}
