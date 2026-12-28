# Component reference

Each page runs an editable PsychoScript example in Blood WebAssembly. Chain modifiers after a component, as in `ui.text("Revenue").size("title").color("mint")`. Type a dot after a call to see available modifiers. Containers accept children as separate arguments or a single array. Try the [live gallery](../gallery.md) to switch examples.

## Common patterns

| Need | Use |
| --- | --- |
| Heading, caption or metric | [text](text.md) with `.size("title")`, `.size("small")` or `.size("display")` |
| Search | [input](input.md) and a table sharing a query field |
| Units and validation feedback | [number](number.md) with `.suffix("seats")`, `.description(…)` and `.error(…)` |
| Toolbar | [row](row.md) with optional `.minWidth(…)` |
| Connected actions | [buttonGroup](buttongroup.md) |
| Form or panel | [card](card.md) with inputs and actions |
| Tags, steps or breadcrumbs | [list](list.md) with `.style("chips")` and `.bind(…)` |
| Vertical tabs | [sidebar](sidebar.md) |
| Collapsible tree | Nested [accordions](accordion.md) |
| Action menu | [dropdown](dropdown.md) with buttons |
| Searchable choices | [select](select.md) with strings or labeled groups |
| Schedule an event | [dateTimePicker](datetimepicker.md) for a local date and time |
| Custom floating content | [popover](popover.md) with child nodes |
| Empty collection with a next action | [ui.emptyState](card.md) with a title, description and buttons |
| Warnings or messages | [callout](callout.md) with a tone and optional label |

## Layout

[column](column.md) · [row](row.md) · [grid](grid.md) · [section](section.md) · [card](card.md) · [scroll](scroll.md) · [stack](stack.md) · [appShell](appshell.md) · [split](split.md) · [sticky](sticky.md) · [space](space.md) · [divider](divider.md)

## Content

[kpi](kpi.md) · [delta](delta.md) · [status](status.md) · [avatar](avatar.md) · [swatch](swatch.md) · [badge](badge.md) · [text](text.md) · [symbol](symbol.md) · [code](code.md) · [markdown](markdown.md) · [list](list.md)

## Actions and navigation

[button](button.md) · [iconButton](iconbutton.md) · [dropdown](dropdown.md) · [buttonGroup](buttongroup.md) · [link](link.md) · [tabs](tabs.md) · [sidebar](sidebar.md) · [accordion](accordion.md)

## Feedback

[callout](callout.md) · [spinner](spinner.md) · [skeleton](skeleton.md) · [dialog](dialog.md) · [drawer](drawer.md) · [contextMenu](contextmenu.md) · [popover](popover.md) · [hoverCard](hovercard.md) · [tooltip](tooltip.md)

## Fields and choices

[input](input.md) · [number](number.md) · [slider](slider.md) · [stepper](stepper.md) · [pagination](pagination.md) · [rating](rating.md) · [calendar](calendar.md) · [checkbox](checkbox.md) · [switch](switch.md) · [toggle](toggle.md) · [select](select.md) · [radio](radio.md) · [segmented](segmented.md) · [combo](combo.md) · [command](command.md) · [multiSelect](multiselect.md) · [transfer](transfer.md) · [reorder](reorder.md) · [datePicker](datepicker.md) · [dateTimePicker](datetimepicker.md) · [dateRange](daterange.md) · [monthPicker](monthpicker.md) · [timePicker](timepicker.md) · [colorPicker](colorpicker.md)

## Native panels

[textarea](textarea.md) · [codeEditor](codeeditor.md) · [richText](richtext.md) · [map](map.md) · [attachment](attachment.md) · [image](image.md) · [gallery](gallery.md) · [compare](compare.md) · [pdf](pdf.md) · [audio](audio.md) · [video](video.md)

## Records

[table](table.md) · [keyValue](keyvalue.md) · [timeline](timeline.md) · [diff](diff.md) · [feed](feed.md) · [virtualList](virtuallist.md) · [sheet](sheet.md) · [kanban](kanban.md) · [jsonViewer](jsonviewer.md) · [console](console.md)

## Charts

[chart](chart.md) · [sparkline](sparkline.md) · [area](area.md) · [bars](bars.md) · [histogram](histogram.md) · [heatmap](heatmap.md) · [pie](pie.md) · [donut](donut.md) · [multiLine](multiline.md) · [stackedBars](stackedbars.md) · [radar](radar.md) · [scatter](scatter.md) · [bubble](bubble.md) · [gantt](gantt.md) · [candlestick](candlestick.md) · [waterfall](waterfall.md) · [funnel](funnel.md) · [treemap](treemap.md) · [network](network.md) · [progress](progress.md) · [gauge](gauge.md) · [ring](ring.md) · [rings](rings.md)

## Graphics

[canvas](canvas.md) · [line](line.md) · [circle](circle.md) · [drawing](drawing.md) · [workflow](workflow.md)

## JavaScript helpers

These helpers compose native components. [Browse all helper examples](helpers.md).

[fromCSV](helpers.md#javascript-helpers-fromcsv) · [toCSV](helpers.md#javascript-helpers-tocsv) · [tokens](helpers.md#javascript-helpers-tokens) · [container](helpers.md#javascript-helpers-container) · [pageHeader](helpers.md#javascript-helpers-pageheader) · [statGrid](helpers.md#javascript-helpers-statgrid) · [action](helpers.md#javascript-helpers-action) · [filters](helpers.md#javascript-helpers-filters) · [dataGrid](helpers.md#javascript-helpers-datagrid) · [bulkActions](helpers.md#javascript-helpers-bulkactions) · [recordDetail](helpers.md#javascript-helpers-recorddetail) · [recordForm](helpers.md#javascript-helpers-recordform) · [resource](helpers.md#javascript-helpers-resource) · [formGrid](helpers.md#javascript-helpers-formgrid) · [toolbar](helpers.md#javascript-helpers-toolbar) · [queryView](helpers.md#javascript-helpers-queryview) · [toCents](helpers.md#javascript-helpers-tocents) · [percentCents](helpers.md#javascript-helpers-percentcents) · [formatCents](helpers.md#javascript-helpers-formatcents) · [moveItem](helpers.md#javascript-helpers-moveitem) · [sortable](helpers.md#javascript-helpers-sortable) · [draggable](helpers.md#javascript-helpers-draggable) · [dropZone](helpers.md#javascript-helpers-dropzone) · [component](helpers.md#javascript-helpers-component) · [records](helpers.md#javascript-helpers-records) · [accordionGroup](helpers.md#javascript-helpers-accordiongroup) · [emptyState](helpers.md#javascript-helpers-emptystate) · [form](helpers.md#javascript-helpers-form) · [decimal](helpers.md#javascript-helpers-decimal) · [breadcrumbs](helpers.md#javascript-helpers-breadcrumbs) · [kbd](helpers.md#javascript-helpers-kbd) · [descriptionList](helpers.md#javascript-helpers-descriptionlist) · [avatarGroup](helpers.md#javascript-helpers-avatargroup) · [tree](helpers.md#javascript-helpers-tree) · [panels](helpers.md#javascript-helpers-panels) · [verticalTabs](helpers.md#javascript-helpers-verticaltabs) · [notifications](helpers.md#javascript-helpers-notifications) · [wizard](helpers.md#javascript-helpers-wizard) · [repeater](helpers.md#javascript-helpers-repeater) · [tagsInput](helpers.md#javascript-helpers-tagsinput) · [commandPalette](helpers.md#javascript-helpers-commandpalette) · [resourceTable](helpers.md#javascript-helpers-resourcetable) · [tableColumn](helpers.md#javascript-helpers-tablecolumn) · [pages](helpers.md#javascript-helpers-pages) · [routes](helpers.md#javascript-helpers-routes) · [route](helpers.md#javascript-helpers-route) · [searchSelect](helpers.md#javascript-helpers-searchselect) · [notice](helpers.md#javascript-helpers-notice) · [datePresets](helpers.md#javascript-helpers-datepresets) · [dashboard](helpers.md#javascript-helpers-dashboard) · [responsive](helpers.md#javascript-helpers-responsive) · [resourceList](helpers.md#javascript-helpers-resourcelist) · [resourceDetail](helpers.md#javascript-helpers-resourcedetail) · [settings](helpers.md#javascript-helpers-settings) · [masterDetail](helpers.md#javascript-helpers-masterdetail) · [editor](helpers.md#javascript-helpers-editor) · [workspace](helpers.md#javascript-helpers-workspace)
