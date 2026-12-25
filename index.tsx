/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { getUserSettingLazy } from "@api/UserSettings";
import { Button } from "@components/Button";
import { Flex } from "@components/Flex";
import { Paragraph } from "@components/Paragraph";
import definePlugin, { OptionType, type PluginSettingComponentProps } from "@utils/types";
import { RunningGameStore as GameStore, TextArea, useEffect, useRef, useState } from "@webpack/common";

const StatusSetting = getUserSettingLazy("status", "status")!;
function GamesInputComponent({ setValue }: PluginSettingComponentProps) {
    const [value, setInputValue] = useState(() => settings.store.games ?? "");
    const [knownGames] = useState(() => {
        const byName = new Map<string, string>();
        for (const game of GameStore.getGamesSeen()) {
            const name = game.name?.trim();
            if (name) byName.set(normalizeGameName(name), name);
        }

        return Array.from(byName, ([normalized, name]) => ({ name, normalized }))
            .sort((a, b) => a.name.localeCompare(b.name));
    });
    const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const pendingValue = useRef(value);
    const setValueRef = useRef(setValue);
    setValueRef.current = setValue;

    useEffect(() => () => {
        if (saveTimer.current) {
            clearTimeout(saveTimer.current);
            setValueRef.current(pendingValue.current);
        }
    }, []);

    function updateValue(nextValue: string) {
        pendingValue.current = nextValue;
        setInputValue(nextValue);
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
            saveTimer.current = undefined;
            setValueRef.current(nextValue);
        }, 250);
    }

    const parts = value.split(/[\n,]/);
    const query = normalizeGameName(parts.at(-1)?.trim() ?? "");
    const alreadySelected = new Set(parts.slice(0, -1).map(game => normalizeGameName(game.trim())).filter(Boolean));
    const suggestions = query
        ? knownGames
            .filter(game => game.normalized.startsWith(query) && game.normalized !== query && !alreadySelected.has(game.normalized))
            .map(game => game.name)
            .slice(0, 8)
        : [];

    function selectGame(name: string) {
        const selectedGames = value.split(/[\n,]/).map(game => game.trim()).filter(Boolean);
        if (selectedGames.length && query) selectedGames[selectedGames.length - 1] = name;
        else selectedGames.push(name);
        const uniqueGames = Array.from(new Map(selectedGames.map(game => [normalizeGameName(game), game])).values());
        const nextValue = `${uniqueGames.join(", ")}, `;
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = undefined;
        pendingValue.current = nextValue;
        setInputValue(nextValue);
        setValueRef.current(nextValue);
    }

    return (
        <Flex flexDirection="column" gap="8px">
            <Paragraph weight="medium">Games that should trigger Do Not Disturb</Paragraph>
            <Paragraph>Separate games with commas. Start typing to see matching games Discord has seen or added to Registered Games. Select a suggestion to add it with a comma.</Paragraph>
            <TextArea
                value={value}
                onChange={updateValue}
                placeholder="Type a game name"
            />
            {suggestions.length > 0 && (
                <Flex gap="8px" style={{ flexWrap: "wrap" }}>
                    {suggestions.map(name => (
                        <Button key={name} variant="secondary" onClick={() => selectGame(name)}>
                            {name}
                        </Button>
                    ))}
                </Flex>
            )}
        </Flex>
    );
}

const settings = definePluginSettings({
    games: {
        type: OptionType.COMPONENT,
        default: "",
        component: props => <GamesInputComponent {...props} />
    },
    setDndWhenInvisible: {
        type: OptionType.BOOLEAN,
        displayName: "Set DND when Invisible",
        description: "Switch from Invisible to Do Not Disturb when a selected game starts",
        default: true
    }
});

function normalizeGameName(name: string) {
    return name.normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

let poller: ReturnType<typeof setInterval> | undefined;
let wasTargetGameRunning = false;
let previousStatus: string | undefined;
let statusSetByPlugin = false;

function getRunningGameNames(): string[] {
    return GameStore.getRunningGames()
        .filter(game => !game.hidden)
        .map(game => String(game.name ?? game.exePath ?? "").trim())
        .filter(Boolean);
}

function isTargetGameRunning(): boolean {
    const names = getRunningGameNames();
    const targetGames = settings.store.games
        .split(/[\n,]/)
        .map(normalizeGameName)
        .filter(Boolean);

    return names.some(name =>
        targetGames.some(target =>
            normalizeGameName(name).includes(target) || target.includes(normalizeGameName(name))
        )
    );
}

function updateStatus() {
    const targetRunning = isTargetGameRunning();
    const currentStatus = StatusSetting.getSetting() as string;

    if (targetRunning && !wasTargetGameRunning) {
        statusSetByPlugin = currentStatus !== "invisible" || settings.store.setDndWhenInvisible;
        previousStatus = statusSetByPlugin ? currentStatus : undefined;

        if (statusSetByPlugin && currentStatus !== "dnd") {
            StatusSetting.updateSetting("dnd");
        }
    } else if (targetRunning && wasTargetGameRunning) {
        if (
            statusSetByPlugin &&
            previousStatus === "invisible" &&
            !settings.store.setDndWhenInvisible &&
            currentStatus === "dnd"
        ) {
            StatusSetting.updateSetting("invisible");
            previousStatus = undefined;
            statusSetByPlugin = false;
        } else if (!statusSetByPlugin && settings.store.setDndWhenInvisible && currentStatus === "invisible") {
            previousStatus = "invisible";
            statusSetByPlugin = true;
            StatusSetting.updateSetting("dnd");
        }
    } else if (!targetRunning && wasTargetGameRunning) {
        // Do not overwrite a status the user changed manually while playing.
        if (statusSetByPlugin && currentStatus === "dnd" && previousStatus) {
            StatusSetting.updateSetting(previousStatus);
        }

        previousStatus = undefined;
        statusSetByPlugin = false;
    }

    wasTargetGameRunning = targetRunning;
}

export default definePlugin({
    name: "SelectiveDND",
    description: "Automatically enables Do Not Disturb for selected games.",
    sourceUrl: "https://github.com/klob1n/selective-dnd/blob/main/index.tsx",
    website: "https://github.com/klob1n/selective-dnd#readme",
    authors: [{ name: "ChadGPT Vibecoding", id: 0n }],
    tags: ["Activity", "Utility"],
    settings,

    start() {
        updateStatus();
        poller = setInterval(updateStatus, 3000);
    },

    stop() {
        if (poller) clearInterval(poller);
        poller = undefined;

        // Restore the previous status when the plugin is disabled, but only
        // if Discord is still set to DND by this plugin.
        const currentStatus = StatusSetting.getSetting() as string;
        if (statusSetByPlugin && currentStatus === "dnd" && previousStatus) {
            StatusSetting.updateSetting(previousStatus);
        }

        wasTargetGameRunning = false;
        previousStatus = undefined;
        statusSetByPlugin = false;
    }
});

