import { beforeEach, describe, expect, it } from "vitest";
import { subchatClient } from "@/services/subchatClient";

describe("SubChat local client", () => {
  beforeEach(async () => {
    localStorage.clear();
    await subchatClient.resetWorkspace();
  });

  it("signs in an existing local account and rejects an invalid password", async () => {
    await expect(subchatClient.login("alex", "wrong")).rejects.toThrow("credentials");
    const session = await subchatClient.login("alex", "subchat");
    expect(session.userId).toBe("u-alex");
    expect((await subchatClient.getSession())?.username).toBe("alex");
  });

  it("soft-deletes a sent message and restores it from the audit record", async () => {
    const session = await subchatClient.login("alex", "subchat");
    const sent = await subchatClient.sendMessage(
      "general",
      session.userId,
      "Test the local sync queue",
    );
    expect(sent.status).toBe("pending");

    await subchatClient.hideMessage(sent.id);
    const hiddenAudit = (await subchatClient.listAuditRecords()).find(
      (record) => record.recordId === sent.id,
    );
    expect(hiddenAudit?.status).toBe("hidden");
    expect(
      (await subchatClient.listMessages("general")).find((message) => message.id === sent.id)
        ?.hidden,
    ).toBe(true);

    await subchatClient.restoreRecord("message", sent.id);
    expect(
      (await subchatClient.listMessages("general")).find((message) => message.id === sent.id)
        ?.hidden,
    ).toBe(false);
  });

  it("shows mentions for the signed-in user and excludes hidden sources from activity", async () => {
    await subchatClient.login("alex", "subchat");
    const mention = await subchatClient.sendMessage(
      "general",
      "u-maya",
      "@alex please review this",
    );
    const other = await subchatClient.sendMessage("general", "u-alex", "@maya please review this");
    expect((await subchatClient.listFeed()).mentions.some((item) => item.id === mention.id)).toBe(
      true,
    );
    expect((await subchatClient.listFeed()).mentions.some((item) => item.id === other.id)).toBe(
      false,
    );
    await subchatClient.hideMessage(mention.id);
    const feed = await subchatClient.listFeed();
    expect(feed.mentions.some((item) => item.id === mention.id)).toBe(false);
    expect(feed.activities.some((item) => item.id === `activity-${mention.id}`)).toBe(false);
    await subchatClient.login("maya", "subchat");
    expect((await subchatClient.listFeed()).mentions.some((item) => item.id === other.id)).toBe(
      true,
    );
  });

  it("creates CIT, TIB, and DOS teams while preserving existing channels and saved themes", async () => {
    expect((await subchatClient.listTeams()).map((team) => team.name)).toEqual([
      "CIT",
      "TIB",
      "DOS",
    ]);
    const channels = await subchatClient.listChannels();
    expect(channels.map((channel) => channel.id)).toEqual(
      expect.arrayContaining(["general", "projects", "cit", "tib", "dos"]),
    );
    expect(channels.filter((channel) => channel.id === "cit")).toHaveLength(1);
    const settings = await subchatClient.getSettings();
    await subchatClient.saveSettings({
      ...settings,
      background: "waves",
      motion: false,
      theme: "dark",
    });
    expect(await subchatClient.getSettings()).toMatchObject({
      background: "waves",
      motion: false,
      theme: "dark",
    });
    expect(
      (await subchatClient.listChannels()).filter((channel) => channel.id === "cit"),
    ).toHaveLength(1);
  });

  it("increments note versions and persists appearance settings", async () => {
    const session = await subchatClient.login("alex", "subchat");
    const original = (await subchatClient.listNotes()).find((note) => note.id === "note-runbook");
    expect(original).toBeDefined();
    if (!original) return;

    const saved = await subchatClient.saveNote({
      id: original.id,
      title: original.title,
      folder: original.folder,
      content: `${original.content}\n\nNew local check.`,
      updatedBy: session.userId,
    });
    expect(saved.version).toBe(original.version + 1);
    expect(saved.updatedBy).toBe("u-alex");

    const settings = await subchatClient.getSettings();
    await subchatClient.saveSettings({
      ...settings,
      theme: "dark",
      accent: "emerald",
      density: "compact",
    });
    expect(await subchatClient.getSettings()).toMatchObject({
      theme: "dark",
      accent: "emerald",
      density: "compact",
    });
  });
});

describe("SubChat local administration", () => {
  beforeEach(async () => {
    localStorage.clear();
    await subchatClient.resetWorkspace();
  });

  it("allows an admin to add a local user and rejects a member", async () => {
    const input = {
      name: "Riley Stone",
      username: "riley",
      title: "Support engineer",
      role: "member" as const,
    };
    await expect(subchatClient.addUser("u-maya", input)).rejects.toThrow("Administrator");

    const user = await subchatClient.addUser("u-alex", input);
    expect(user).toMatchObject({
      name: "Riley Stone",
      username: "riley",
      initials: "RS",
      presence: "offline",
    });
    expect((await subchatClient.listUsers()).some((item) => item.id === user.id)).toBe(true);
    expect((await subchatClient.listDirectMessages()).some((dm) => dm.userId === user.id)).toBe(
      true,
    );
    await expect(subchatClient.addUser("u-alex", input)).rejects.toThrow("already in use");
  });
});
