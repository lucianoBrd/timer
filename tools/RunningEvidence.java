import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.DecompInterface;
import java.io.PrintWriter;

public class RunningEvidence extends GhidraScript {
    public void run() throws Exception {
        var dc = new DecompInterface();
        try (var report = new PrintWriter(getScriptArgs()[0], "UTF-8")) {
            report.println(currentProgram.getExecutableSHA256());
            dc.openProgram(currentProgram);
            var functions = currentProgram.getFunctionManager().getFunctions(true);
            while (functions.hasNext() && !monitor.isCancelled()) {
                var function = functions.next();
                String name = function.getName(true);
                boolean coherence = getScriptArgs().length>1 && getScriptArgs()[1].equals("coherence");
                if (coherence ? !name.matches(".*(genux::coherence::MainActivity|::BackgroundMode::|::NativeAudio::).*") : !name.contains("runningmetronome") || name.contains("::R$")) continue;
                report.println(function.getEntryPoint() + " " + name);
                if (!coherence && !name.matches(".*(BeatController|MetronomeServices|MetronomeFragment|AudioGenerator|SettingsFragment).*")) continue;
                if (name.contains("::access$") || name.contains("ExternalSynthetic")) continue;
                var result = dc.decompileFunction(function, 8, monitor);
                if (result.decompileCompleted()) report.println(result.getDecompiledFunction().getC());
            }
        } finally { dc.dispose(); }
    }
}
