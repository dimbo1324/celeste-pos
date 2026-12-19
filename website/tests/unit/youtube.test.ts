import { describe, expect, it } from "vitest";
import { CAPTIONS_OFF, LISTENING, command, playerMessage } from "../../src/lib/youtube";

describe("the YouTube player's message channel", () => {
  it("speaks the protocol of the IFrame API", () => {
    expect(JSON.parse(LISTENING)).toEqual({ event: "listening", id: 1, channel: "widget" });
    expect(JSON.parse(command("pauseVideo"))).toEqual({
      event: "command",
      func: "pauseVideo",
      args: [],
      id: 1,
      channel: "widget",
    });
    expect(CAPTIONS_OFF.map((m) => JSON.parse(m).args)).toEqual([["captions"], ["cc"]]);
  });

  it("reads the events, the state and the video", () => {
    expect(playerMessage('{"event":"onReady","info":{"apiInterface":[]}}')).toEqual({
      event: "onReady",
    });
    expect(playerMessage('{"event":"onStateChange","info":1}')).toEqual({
      event: "onStateChange",
      state: 1,
    });
    expect(
      playerMessage(
        '{"event":"infoDelivery","info":{"playerState":3,"videoData":{"video_id":"rZYQWTLAwzA"}}}',
      ),
    ).toEqual({ event: "infoDelivery", state: 3, videoId: "rZYQWTLAwzA" });
    expect(playerMessage('{"event":"infoDelivery","info":{"videoData":null}}')).toEqual({
      event: "infoDelivery",
    });
    expect(playerMessage('{"event":"infoDelivery","info":{"videoData":{"video_id":""}}}')).toEqual({
      event: "infoDelivery",
    });
    expect(playerMessage('{"event":"onApiChange","info":null}')).toEqual({ event: "onApiChange" });
  });

  it("ignores everything that is not a message of the player", () => {
    expect(playerMessage({ event: "onReady" })).toBeNull();
    expect(playerMessage("not json")).toBeNull();
    expect(playerMessage("42")).toBeNull();
    expect(playerMessage('{"info":1}')).toBeNull();
  });
});
