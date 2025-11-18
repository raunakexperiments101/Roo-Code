import * as vscode from "vscode"
import { ClineAsk, InteractiveAsk, IdleAsk, ResumableAsk } from "@roo-code/types"
import { t } from "../../i18n"

/**
 * Service responsible for showing notifications when the agent is blocked
 * and requires user input or manual intervention.
 */
export class AgentBlockageNotificationService {
	private lastNotificationTime: Map<string, number> = new Map()
	private readonly NOTIFICATION_THROTTLE_MS = 5000 // Don't show same notification more than once per 5 seconds

	/**
	 * Show a notification when the agent is blocked and needs user input
	 * @param taskId The ID of the task that's blocked
	 * @param askType The type of ask that's blocking the agent
	 * @param message Optional custom message to display
	 */
	public notifyAgentBlocked(taskId: string, askType: ClineAsk, message?: string): void {
		// Throttle notifications to avoid spamming the user
		const notificationKey = `${taskId}-${askType}`
		const now = Date.now()
		const lastTime = this.lastNotificationTime.get(notificationKey)

		if (lastTime && now - lastTime < this.NOTIFICATION_THROTTLE_MS) {
			return
		}

		this.lastNotificationTime.set(notificationKey, now)

		// Determine the notification message and type based on the ask type
		const notificationInfo = this.getNotificationInfo(askType, message)

		if (!notificationInfo) {
			return
		}

		// Show the notification with an action button to open the Roo Code panel
		this.showNotification(notificationInfo.message, notificationInfo.severity)
	}

	/**
	 * Clear notification throttle for a specific task (e.g., when task is resumed or completed)
	 * @param taskId The ID of the task
	 */
	public clearThrottle(taskId: string): void {
		// Remove all throttle entries for this task
		const keysToDelete: string[] = []
		for (const key of this.lastNotificationTime.keys()) {
			if (key.startsWith(`${taskId}-`)) {
				keysToDelete.push(key)
			}
		}
		keysToDelete.forEach((key) => this.lastNotificationTime.delete(key))
	}

	/**
	 * Get notification information based on the ask type
	 */
	private getNotificationInfo(
		askType: ClineAsk,
		customMessage?: string,
	): { message: string; severity: "info" | "warning" } | null {
		// Interactive asks - require immediate user action
		if (this.isInteractiveAsk(askType)) {
			return {
				message: customMessage || t("common:notifications.agent_needs_input"),
				severity: "info",
			}
		}

		// Idle asks - agent is waiting for user decision
		if (this.isIdleAsk(askType)) {
			return {
				message: customMessage || t("common:notifications.agent_needs_intervention"),
				severity: "warning",
			}
		}

		// Resumable asks - agent needs confirmation to resume
		if (this.isResumableAsk(askType)) {
			return {
				message: customMessage || t("common:notifications.agent_needs_resume_confirmation"),
				severity: "info",
			}
		}

		return null
	}

	/**
	 * Show a notification with an action button
	 */
	private showNotification(message: string, severity: "info" | "warning"): void {
		const action = t("common:notifications.open_roo_code")

		const showNotificationFn =
			severity === "warning" ? vscode.window.showWarningMessage : vscode.window.showInformationMessage

		showNotificationFn(message, action).then((selection) => {
			if (selection === action) {
				// Open the Roo Code panel
				vscode.commands.executeCommand("roo-code.plusButtonClicked")
			}
		})
	}

	/**
	 * Type guard for interactive asks
	 */
	private isInteractiveAsk(ask: ClineAsk): ask is InteractiveAsk {
		const interactiveAsks: readonly ClineAsk[] = [
			"followup",
			"command",
			"tool",
			"browser_action_launch",
			"use_mcp_server",
		]
		return interactiveAsks.includes(ask)
	}

	/**
	 * Type guard for idle asks
	 */
	private isIdleAsk(ask: ClineAsk): ask is IdleAsk {
		const idleAsks: readonly ClineAsk[] = [
			"completion_result",
			"api_req_failed",
			"resume_completed_task",
			"mistake_limit_reached",
			"auto_approval_max_req_reached",
		]
		return idleAsks.includes(ask)
	}

	/**
	 * Type guard for resumable asks
	 */
	private isResumableAsk(ask: ClineAsk): ask is ResumableAsk {
		const resumableAsks: readonly ClineAsk[] = ["resume_task"]
		return resumableAsks.includes(ask)
	}
}
