import DockerVolumeLab from '#/features/bindmount-namevolume'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/docker/volume')({
  component: DockerVolumeLab,
})
