import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import * as vscode from "vscode"
import { AgentBlockageNotificationService } from "../AgentBlockageNotificationService"

// Mock vscode
vi.mock("vscode", () => ({
	window: {
		showInformationMessage: vi.fn(),
		showWarningMessage: vi.fn(),
	},
	commands: {
		executeCommand: vi.fn(),
	},
}))

// Mock i18n
vi.mock("../../../i18n", () => ({
	t: vi.fn((key: string) => {
		const translations: Record<string, string> = {
			"common:notifications.agent_needs_input": "Roo Code needs your input to continue",
			"common:notifications.agent_needs_intervention": "Roo Code needs manual intervention",
			"common:notifications.agent_needs_resume_confirmation": "Roo Code is waiting for confirmation to resume",
			"common:notifications.open_roo_code": "Open Roo Code",
		}
		return translations[key] || key
	}),
}))

describe("AgentBlockageNotificationService", () => {
	let service: AgentBlockageNotificationService

	beforeEach(() => {
		service = new AgentBlockageNotificationService()
		vi.clearAllMocks()
	})

	afterEach(() => {
		vi.clearAllTimers()
	})

	describe("notifyAgentBlocked", () => {
		it("should show info notification for interactive asks", () => {
			service.notifyAgentBlocked("task-1", "followup")

			expect(vscode.window.showInformationMessage).toHaveBeenCalledWith(
				"Roo Code needs your input to continue",
				"Open Roo Code",
			)
		})

		it("should show info notification for command asks", () => {
			service.notifyAgentBlocked("task-1", "command")

			expect(vscode.window.showInformationMessage).toHaveBeenCalledWith(
				"Roo Code needs your input to continue",
				"Open Roo Code",
			)
		})

		it("should show info notification for tool asks", () => {
			service.notifyAgentBlocked("task-1", "tool")

			expect(vscode.window.showInformationMessage).toHaveBeenCalledWith(
				"Roo Code needs your input to continue",
				"Open Roo Code",
			)
		})

		it("should show warning notification for idle asks", () => {
			service.notifyAgentBlocked("task-1", "completion_result")

			expect(vscode.window.showWarningMessage).toHaveBeenCalledWith(
				"Roo Code needs manual intervention",
				"Open Roo Code",
			)
		})

		it("should show warning notification for api_req_failed", () => {
			service.notifyAgentBlocked("task-1", "api_req_failed")

			expect(vscode.window.showWarningMessage).toHaveBeenCalledWith(
				"Roo Code needs manual intervention",
				"Open Roo Code",
			)
		})

		it("should show warning notification for mistake_limit_reached", () => {
			service.notifyAgentBlocked("task-1", "mistake_limit_reached")

			expect(vscode.window.showWarningMessage).toHaveBeenCalledWith(
				"Roo Code needs manual intervention",
				"Open Roo Code",
			)
		})

		it("should show info notification for resumable asks", () => {
			service.notifyAgentBlocked("task-1", "resume_task")

			expect(vscode.window.showInformationMessage).toHaveBeenCalledWith(
				"Roo Code is waiting for confirmation to resume",
				"Open Roo Code",
			)
		})

		it("should use custom message when provided", () => {
			service.notifyAgentBlocked("task-1", "followup", "Custom message")

			expect(vscode.window.showInformationMessage).toHaveBeenCalledWith("Custom message", "Open Roo Code")
		})

		it("should throttle duplicate notifications", () => {
			service.notifyAgentBlocked("task-1", "followup")
			service.notifyAgentBlocked("task-1", "followup")
			service.notifyAgentBlocked("task-1", "followup")

			// Should only show notification once due to throttling
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(1)
		})

		it("should allow notifications for different tasks", () => {
			service.notifyAgentBlocked("task-1", "followup")
			service.notifyAgentBlocked("task-2", "followup")

			// Should show notification for both tasks
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(2)
		})

		it("should allow notifications for different ask types on same task", () => {
			service.notifyAgentBlocked("task-1", "followup")
			service.notifyAgentBlocked("task-1", "command")

			// Should show notification for both ask types
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(2)
		})

		it("should not show notification for non-blocking asks", () => {
			service.notifyAgentBlocked("task-1", "command_output")

			// command_output is non-blocking, so no notification should be shown
			expect(vscode.window.showInformationMessage).not.toHaveBeenCalled()
			expect(vscode.window.showWarningMessage).not.toHaveBeenCalled()
		})
	})

	describe("clearThrottle", () => {
		it("should clear throttle for a specific task", () => {
			service.notifyAgentBlocked("task-1", "followup")
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(1)

			// This should be throttled
			service.notifyAgentBlocked("task-1", "followup")
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(1)

			// Clear throttle
			service.clearThrottle("task-1")

			// Now it should show again
			service.notifyAgentBlocked("task-1", "followup")
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(2)
		})

		it("should not affect throttle for other tasks", () => {
			service.notifyAgentBlocked("task-1", "followup")
			service.notifyAgentBlocked("task-2", "followup")
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(2)

			// Clear throttle for task-1
			service.clearThrottle("task-1")

			// task-2 should still be throttled
			service.notifyAgentBlocked("task-2", "followup")
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(2)

			// task-1 should not be throttled
			service.notifyAgentBlocked("task-1", "followup")
			expect(vscode.window.showInformationMessage).toHaveBeenCalledTimes(3)
		})
	})
})
