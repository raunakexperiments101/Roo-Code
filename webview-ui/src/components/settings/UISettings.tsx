import { HTMLAttributes, useState, useEffect } from "react"
import { useAppTranslation } from "@/i18n/TranslationContext"
import { VSCodeCheckbox, VSCodeTextField } from "@vscode/webview-ui-toolkit/react"
import { Glasses } from "lucide-react"
import { telemetryClient } from "@/utils/TelemetryClient"

import { SetCachedStateField } from "./types"
import { SectionHeader } from "./SectionHeader"
import { Section } from "./Section"
import { ExtensionStateContextType } from "@/context/ExtensionStateContext"

interface UISettingsProps extends HTMLAttributes<HTMLDivElement> {
	reasoningBlockCollapsed: boolean
	accentColor?: string
	setCachedStateField: SetCachedStateField<keyof ExtensionStateContextType>
}

export const UISettings = ({ reasoningBlockCollapsed, accentColor, setCachedStateField, ...props }: UISettingsProps) => {
	const { t } = useAppTranslation()
	const [localAccentColor, setLocalAccentColor] = useState(accentColor || "")

	// Sync local state when prop changes
	useEffect(() => {
		setLocalAccentColor(accentColor || "")
	}, [accentColor])

	const handleReasoningBlockCollapsedChange = (value: boolean) => {
		setCachedStateField("reasoningBlockCollapsed", value)

		// Track telemetry event
		telemetryClient.capture("ui_settings_collapse_thinking_changed", {
			enabled: value,
		})
	}

	const handleAccentColorChange = (value: string) => {
		setLocalAccentColor(value)
		setCachedStateField("accentColor", value)

		// Track telemetry event
		telemetryClient.capture("ui_settings_accent_color_changed", {
			color: value,
		})
	}

	return (
		<div {...props}>
			<SectionHeader>
				<div className="flex items-center gap-2">
					<Glasses className="w-4" />
					<div>{t("settings:sections.ui")}</div>
				</div>
			</SectionHeader>

			<Section>
				<div className="space-y-6">
					{/* Collapse Thinking Messages Setting */}
					<div className="flex flex-col gap-1">
						<VSCodeCheckbox
							checked={reasoningBlockCollapsed}
							onChange={(e: any) => handleReasoningBlockCollapsedChange(e.target.checked)}
							data-testid="collapse-thinking-checkbox">
							<span className="font-medium">{t("settings:ui.collapseThinking.label")}</span>
						</VSCodeCheckbox>
						<div className="text-vscode-descriptionForeground text-sm ml-5 mt-1">
							{t("settings:ui.collapseThinking.description")}
						</div>
					</div>

					{/* Accent Color Setting */}
					<div className="flex flex-col gap-2">
						<label htmlFor="accent-color-input" className="font-medium">
							{t("settings:ui.accentColor.label")}
						</label>
						<VSCodeTextField
							id="accent-color-input"
							value={localAccentColor}
							placeholder="#FF5733"
							onInput={(e: any) => handleAccentColorChange(e.target.value)}
							data-testid="accent-color-input"
							style={{ width: "200px" }}
						/>
						<div className="text-vscode-descriptionForeground text-sm">
							{t("settings:ui.accentColor.description")}
						</div>
						{localAccentColor && (
							<div className="flex items-center gap-2 mt-1">
								<div
									className="w-6 h-6 rounded border border-vscode-input-border"
									style={{ backgroundColor: localAccentColor }}
								/>
								<span className="text-sm text-vscode-descriptionForeground">Preview</span>
							</div>
						)}
					</div>
				</div>
			</Section>
		</div>
	)
}
