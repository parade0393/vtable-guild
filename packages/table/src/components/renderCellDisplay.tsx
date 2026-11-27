import { CheckCircleFilledIcon, CloseCircleFilledIcon } from '@vtable-guild/icons'
import type { SubThemeSlots } from '../context'
import type { CellDisplay } from '../utils/cell'

type DisplaySlots = Pick<
  SubThemeSlots,
  | 'cellProgress'
  | 'cellProgressTrack'
  | 'cellProgressBar'
  | 'cellProgressText'
  | 'cellTag'
  | 'cellStatus'
>

export function renderCellDisplay(cell: CellDisplay, slots?: DisplaySlots) {
  return cell.presentation === 'progress' && cell.progress ? (
    <span
      class={slots?.cellProgress()}
      data-vtg-field="progress"
      role="progressbar"
      aria-label={cell.tooltipText}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={cell.progress.percent}
    >
      <span class={slots?.cellProgressTrack()}>
        <span
          class={slots?.cellProgressBar()}
          data-status={cell.status ?? 'processing'}
          style={{ width: `${cell.progress.percent}%` }}
        />
      </span>
      {cell.progress.showValue ? (
        <span class={slots?.cellProgressText()} data-status={cell.status}>
          {cell.status === 'success' ? (
            <CheckCircleFilledIcon />
          ) : cell.status === 'error' ? (
            <CloseCircleFilledIcon fill-rule="evenodd" />
          ) : (
            cell.content
          )}
        </span>
      ) : null}
    </span>
  ) : cell.presentation === 'tag' ? (
    <span class={slots?.cellTag()} data-status={cell.status ?? 'default'} data-vtg-field="tag">
      {cell.content}
    </span>
  ) : cell.status ? (
    <span class={slots?.cellStatus()} data-status={cell.status}>
      {cell.content}
    </span>
  ) : (
    cell.content
  )
}
