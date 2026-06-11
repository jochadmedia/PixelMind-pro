# Implementation Plan: Cinematic Studio Reverse-Engineering Workspace

This plan implements **The Dynamic Studio Bridging Code** in PixelMind Pro, transforming reference images/videos into actionable pre-visualization assets for physical cinematographers and AI filmmakers.

## User Review Required

> [!IMPORTANT]
> The AI must return a structured JSON response to render the interactive 3D Lighting Plot. We will inject system instructions to ensure the model outputs a parseable ````json ... ```` code block containing:
> 1. Coordinates and angles of the lights (Key, Fill, Rim).
> 2. Camera lens, focal length, height, and angle.
> 3. AI translation parameters (Midjourney `--sref`, Runway/Luma motion codes).

## Proposed Changes

### 1. Types Definition
#### [MODIFY] [types.ts](file:///C:/Users/joech/Desktop/CHAD APPS/PixelMind-Pro/types.ts)
Add interfaces for representing the studio blueprint coordinates:
*   `LightSource`: position (x, y coordinates in percent), type (Key, Fill, Back/Rim), intensity, and color temperature.
*   `CameraSetup`: type (e.g., Anamorphic, Prime), focal length (e.g., 35mm), angle/pitch, and distance.
*   `AIStudioParameters`: Midjourney prompt style, `--sref` style seed, and Luma/Runway motion slider vector coordinates.

### 2. Service Layer
#### [MODIFY] [geminiService.ts](file:///C:/Users/joech/Desktop/CHAD APPS/PixelMind-Pro/services/geminiService.ts)
*   Enhance prompt logic to request structured layout data when a user triggers visual reverse-engineering modules (like technical description or technical meta).
*   Add parsing logic to extract the JSON segment from the LLM markdown response.

### 3. Frontend & Visualizer UI
#### [MODIFY] [App.tsx](file:///C:/Users/joech/Desktop/CHAD APPS/PixelMind-Pro/App.tsx)
*   Create a tab/section in the right-side output panel called **"Cinematic Blueprint"**.
*   Implement a **2D/3D Top-Down Interactive Studio Canvas (SVG-based)** showing:
    *   **Subject (Actor/Object):** Positioned at the center of the set.
    *   **Camera Position:** Shows angle and field of view cone matching the analyzed lens.
    *   **Light Icons:** Arrow vectors showing key, fill, and back/rim light sources entering the set.
*   Build the **AI Cinematic Prompt Studio Card** exposing:
    *   Midjourney `--sref` prompt copy button.
    *   Runway/Luma Motion Profile vectors (e.g., `Pan Right: 4`, `Zoom In: 2`).
    *   A button to download the 3D Lighting Plot as a **Grip/Lighting Sheet PDF**.

## Verification Plan

### Automated Tests
*   Verify JSON parsing logic handles partial or broken models.

### Manual Verification
1. Upload a cinematic reference frame.
2. Select the **Technical Meta** module.
3. Verify that the SVG Lighting Plot renders the light sources in the correct directions.
4. Confirm that the copy button works for the Midjourney style prompts.
