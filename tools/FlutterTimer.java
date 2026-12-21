import ghidra.app.script.GhidraScript;
import ghidra.program.model.mem.Memory;
import java.nio.charset.StandardCharsets;
import java.io.PrintWriter;

public class FlutterTimer extends GhidraScript {
    public void run() throws Exception {
        Memory mem = currentProgram.getMemory();
        try (PrintWriter report = new PrintWriter(getScriptArgs()[0], "UTF-8")) {
            report.println(currentProgram.getExecutableSHA256());
            for (String token : new String[]{"_kDartIsolateSnapshotData", "restBetweenCycles", "cooldown", "soundScheme", "stopwatch", "tabata", "countdown", "intervals", "templates.json", "skipLastRest", "timeCap", "rounds", "tickTock", "workoutHistory", "metronome"}) {
                var address = mem.findBytes(currentProgram.getMinAddress(), token.getBytes(StandardCharsets.UTF_8), null, true, monitor);
                if (address != null) report.println(address + " " + mem.getBlock(address).getName() + " " + token);
            }
        }
    }
}
