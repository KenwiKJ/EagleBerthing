import { DefaultSite, SessionExtended, UserEagle } from '@/types/sessison/sessionType';

interface intProps {
  session: any
  addition?: any
}

export default function HeaderReq(props: intProps) {
  const { session, addition } = props

  if (!session) {
    return {}
  }

  const sessionExtended: SessionExtended = session
  const defaulSite: DefaultSite = sessionExtended.userEagle.defaultSite
  const userEagle: UserEagle = sessionExtended.userEagle
  const accessToken = `Bearer ${sessionExtended.accessToken}`

  return {
    Authorization: accessToken,
    'Group-Id': defaulSite.groupId,
    'Site-Id': defaulSite.siteId,
    'Username' : userEagle.id,
    'KdAgen': userEagle.kdAgen,
    ...addition
  }
}
