package ru.conveer.chaos;

import static org.junit.Assert.*;
import android.content.Context;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.InputStream;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class OfflineAssetsTest {
    @Test
    public void containsPackagedGame() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("ru.conveer.chaos", context.getPackageName());
        for (String file : new String[]{"index.html", "loop.mp3", "hand.svg", "icon.png"}) {
            try (InputStream asset = context.getAssets().open("public/" + file)) {
                assertTrue(file, asset.read() >= 0);
            }
        }
    }
}
