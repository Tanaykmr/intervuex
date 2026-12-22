import { DeviceSettings, useCall, VideoPreview } from "@stream-io/video-react-sdk";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Card } from "./ui/card";
import { CameraIcon, Loader2Icon, MicIcon, SettingsIcon } from "lucide-react";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Button } from "./ui/button";

function MeetingSetup({ onSetupComplete }: { onSetupComplete: () => void }) {
  const [isCameraDisabled, setIsCameraDisabled] = useState(true);
  const [isMicDisabled, setIsMicDisabled] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const call = useCall();

  useEffect(() => {
    if (!call) return;
    if (isCameraDisabled) call.camera.disable();
    else call.camera.enable();
  }, [isCameraDisabled, call]);

  useEffect(() => {
    if (!call) return;
    if (isMicDisabled) call.microphone.disable();
    else call.microphone.enable();
  }, [isMicDisabled, call]);

  if (!call) return null;

  const handleJoin = async () => {
    setIsJoining(true);
    try {
      await call.join();
      onSetupComplete();
    } catch (error) {
      console.error(error);
      toast.error("Failed to join meeting. Please try again.");
      setIsJoining(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-4rem-1px)] items-center justify-center py-6">
      <div className="mx-auto w-full max-w-7xl">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="flex flex-col p-6">
            <div>
              <h1 className="mb-1 text-xl font-semibold">Camera Preview</h1>
              <p className="text-sm text-muted-foreground">
                Check your camera and microphone before you join.
              </p>
            </div>

            <div className="relative mt-4 min-h-[400px] flex-1 overflow-hidden rounded-lg border bg-muted/50">
              <div className="absolute inset-0">
                <VideoPreview className="h-full w-full" />
              </div>
            </div>
          </Card>

          <Card className="flex flex-col p-6">
            <div>
              <h2 className="mb-1 text-xl font-semibold">Meeting Details</h2>
              <p className="break-all font-mono text-sm text-muted-foreground">{call.id}</p>
            </div>

            <div className="mt-8 flex flex-1 flex-col justify-between gap-8">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                      <CameraIcon className="size-5 text-primary" aria-hidden="true" />
                    </div>
                    <div>
                      <Label htmlFor="setup-camera" className="text-base">
                        Camera
                      </Label>
                      <p className="text-sm text-muted-foreground">{isCameraDisabled ? "Off" : "On"}</p>
                    </div>
                  </div>
                  <Switch
                    id="setup-camera"
                    checked={!isCameraDisabled}
                    onCheckedChange={(checked) => setIsCameraDisabled(!checked)}
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                      <MicIcon className="size-5 text-primary" aria-hidden="true" />
                    </div>
                    <div>
                      <Label htmlFor="setup-microphone" className="text-base">
                        Microphone
                      </Label>
                      <p className="text-sm text-muted-foreground">{isMicDisabled ? "Off" : "On"}</p>
                    </div>
                  </div>
                  <Switch
                    id="setup-microphone"
                    checked={!isMicDisabled}
                    onCheckedChange={(checked) => setIsMicDisabled(!checked)}
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                      <SettingsIcon className="size-5 text-primary" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-medium">Settings</p>
                      <p className="text-sm text-muted-foreground">Choose camera, microphone and speaker</p>
                    </div>
                  </div>
                  <DeviceSettings />
                </div>
              </div>

              <Button className="w-full" size="lg" onClick={handleJoin} disabled={isJoining}>
                {isJoining && <Loader2Icon className="animate-spin" aria-hidden="true" />}
                Join Meeting
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
export default MeetingSetup;
