import { useState } from 'react'

import { Checkbox } from '@/components/liquid-glass/controls/Checkbox'

export default function Demo() {
  const [remember, setRemember] = useState(true)
  return (
    <div className="flex flex-col gap-4">
      <Checkbox label="Lembrar opção" checked={remember} onChange={setRemember} />
      <Checkbox label="Circular" shape="circle" checked={false} />
    </div>
  )
}
