import * as RPNInput from 'react-phone-number-input'

import type { PhoneValue } from './phone-input.types'

const getDialingCode = (country: RPNInput.Country | undefined) =>
  country ? RPNInput.getCountryCallingCode(country) : undefined

export const getPhoneInputValue = (phone: PhoneValue | null | undefined) => {
  if (!phone?.number) {
    return undefined
  }

  const isInternational = phone.number.startsWith('+')

  if (isInternational) {
    return phone.number
  }

  const country = phone.iso as RPNInput.Country | undefined
  let ddi = phone.ddi

  if (!ddi) {
    ddi = getDialingCode(country)
  }

  return ddi ? `+${ddi}${phone.number}` : phone.number
}

const getNationalNumber = (phoneNumber: string, ddi: string | undefined) => {
  if (!ddi) {
    return phoneNumber
  }

  const isInternational = phoneNumber.startsWith('+')

  if (!isInternational) {
    return phoneNumber
  }

  const digits = phoneNumber.replace(/\D/g, '')

  const hasDialingCode = digits.startsWith(ddi)

  return hasDialingCode ? digits.slice(ddi.length) : digits
}

const TYPED_KEPT = 8

// One value as a key: its three parts, which a copy of it shares.
export const typedKeyOf = (phone: PhoneValue) =>
  `${phone.ddi ?? ''}|${phone.iso ?? ''}|${phone.number ?? ''}`

// Keeps the text typed for a value, dropping the oldest past the last few.
export const rememberTyped = (
  kept: Map<string, string>,
  key: string,
  text: string,
) => {
  kept.delete(key)
  kept.set(key, text)

  if (kept.size > TYPED_KEPT) {
    const oldest = kept.keys().next().value

    if (oldest !== undefined) {
      kept.delete(oldest)
    }
  }
}

export const getPhoneValue = (
  phoneNumber: string,
  fallbackCountry: RPNInput.Country | undefined,
): PhoneValue => {
  const parsedPhoneNumber = RPNInput.parsePhoneNumber(phoneNumber)
  // A number of a range no carrier holds (a fictional one, a new area code)
  // names no country of its own: the main country of its calling code is
  // the first the code may belong to (+1 is the United States), before the
  // picker's.
  const isoCountry =
    parsedPhoneNumber?.country ??
    (parsedPhoneNumber?.getPossibleCountries()[0] as
      | RPNInput.Country
      | undefined) ??
    fallbackCountry
  const iso = isoCountry ?? ''
  const ddi =
    parsedPhoneNumber?.countryCallingCode ?? getDialingCode(isoCountry)

  return {
    ddi,
    iso,
    number:
      parsedPhoneNumber?.nationalNumber ?? getNationalNumber(phoneNumber, ddi),
  }
}
