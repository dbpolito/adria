#import <AppKit/AppKit.h>
#import <AVKit/AVKit.h>
#import <PDFKit/PDFKit.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#import <MapKit/MapKit.h>
#import <Security/Security.h>
#import <UserNotifications/UserNotifications.h>
#include "../.adria-build/icon.h"

// Direct launches (including run.sh) have no .app bundle for macOS to read.
// Give Launch Services the display name without changing the CLI filename.
__attribute__((used, section("__TEXT,__info_plist")))
static const char adria_info[] =
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
    "<plist version=\"1.0\"><dict>"
    "<key>CFBundleName</key><string>Adria</string>"
    "<key>CFBundleDisplayName</key><string>Adria</string>"
    "</dict></plist>";

// AppKit builds the application menu before adria_set_icon runs.
__attribute__((constructor))
static void adria_process_name(void) {
    @autoreleasepool {
        NSProcessInfo.processInfo.processName = @"Adria";
    }
}

void adria_set_icon(void) {
    @autoreleasepool {
        NSData *data = [NSData dataWithBytes:deploy_adria_1024_png length:sizeof deploy_adria_1024_png];
        NSImage *image = [[NSImage alloc] initWithData:data];
        if (image) NSApp.applicationIconImage = image;
    }
}

static int tray_event;
static NSStatusItem *tray_item;
@interface AdriaTray : NSObject
@end
@implementation AdriaTray
- (void)toggle:(id)sender {
    if (NSApp.currentEvent.type == NSEventTypeRightMouseUp) {
        NSMenu *menu = [NSMenu new];
        NSMenuItem *quit = [menu addItemWithTitle:@"Quit Adria" action:@selector(quit:) keyEquivalent:@""];
        quit.target = self;
        tray_item.menu = menu;
        [tray_item.button performClick:nil];
        tray_item.menu = nil;
    } else tray_event = 1;
}
- (void)quit:(id)sender { tray_event = 2; }
@end

int32_t adria_tray_open(const uint8_t *mark, size_t len) {
    @autoreleasepool {
        static AdriaTray *target;
        target = [AdriaTray new];
        tray_item = [NSStatusBar.systemStatusBar statusItemWithLength:NSSquareStatusItemLength];
        NSImage *icon = [[NSImage alloc] initWithData:[NSData dataWithBytes:mark length:len]];
        icon.size = NSMakeSize(18, 18);
        icon.template = YES;
        tray_item.button.image = icon;
        tray_item.button.toolTip = @"Adria";
        tray_item.button.target = target;
        tray_item.button.action = @selector(toggle:);
        [tray_item.button sendActionOn:NSEventMaskLeftMouseUp | NSEventMaskRightMouseUp];
        return tray_item.button != nil;
    }
}

int32_t adria_tray_poll(void) {
    int event = tray_event;
    tray_event = 0;
    return event;
}

void adria_notify(const uint8_t *text, size_t len) {
    @autoreleasepool {
        if (!NSBundle.mainBundle.bundleIdentifier) {
            [NSApp requestUserAttention:NSInformationalRequest];
            return;
        }
        NSString *body = [[NSString alloc] initWithBytes:text length:len encoding:NSUTF8StringEncoding];
        UNUserNotificationCenter *center = UNUserNotificationCenter.currentNotificationCenter;
        [center requestAuthorizationWithOptions:UNAuthorizationOptionAlert completionHandler:^(BOOL granted, NSError *error) {
            if (!granted) return;
            UNMutableNotificationContent *content = [UNMutableNotificationContent new];
            content.title = @"Adria";
            content.body = body;
            [center addNotificationRequest:[UNNotificationRequest requestWithIdentifier:NSUUID.UUID.UUIDString
                content:content trigger:nil] withCompletionHandler:nil];
        }];
    }
}

int32_t adria_vault(int32_t op, const uint8_t *key, size_t n, const uint8_t *value, size_t len,
                    uint8_t *out, size_t cap) {
    @autoreleasepool {
        if (n != 64 || len > cap) return -1;
        NSString *account = [[NSString alloc] initWithBytes:key length:n encoding:NSASCIIStringEncoding];
        NSMutableDictionary *q = [@{(__bridge id)kSecClass:(__bridge id)kSecClassGenericPassword,
            (__bridge id)kSecAttrService:@"org.adria.mcp", (__bridge id)kSecAttrAccount:account} mutableCopy];
        OSStatus status;
        if (op == 0) {
            q[(__bridge id)kSecReturnData] = @YES;
            CFTypeRef result = NULL;
            status = SecItemCopyMatching((__bridge CFDictionaryRef)q, &result);
            if (status == errSecItemNotFound) return 0;
            if (status != errSecSuccess) return -1;
            NSData *data = CFBridgingRelease(result);
            if (data.length > cap) return -1;
            memcpy(out, data.bytes, data.length);
            return (int32_t)data.length;
        }
        if (op == 2) {
            status = SecItemDelete((__bridge CFDictionaryRef)q);
            return status == errSecSuccess || status == errSecItemNotFound ? 0 : -1;
        }
        NSDictionary *fields = @{(__bridge id)kSecValueData:[NSData dataWithBytes:value length:len]};
        status = SecItemUpdate((__bridge CFDictionaryRef)q, (__bridge CFDictionaryRef)fields);
        if (status == errSecItemNotFound) {
            [q addEntriesFromDictionary:fields];
            status = SecItemAdd((__bridge CFDictionaryRef)q, NULL);
        }
        return status == errSecSuccess ? 0 : -1;
    }
}

// Resolve this executable for worker launches and gallery pages, even when a
// snapshot was opened from a different working directory.
int32_t adria_executable(uint8_t *out, size_t cap) {
    @autoreleasepool {
        // Finder launches apps without a writable working directory. Keep
        // CLI arguments and child processes relative to their caller.
        if ([NSBundle.mainBundle.bundleIdentifier isEqualToString:@"dev.dbpolito.adria"] &&
            NSProcessInfo.processInfo.arguments.count == 1) {
            NSFileManager *fs = NSFileManager.defaultManager;
            NSURL *support = [fs URLForDirectory:NSApplicationSupportDirectory inDomain:NSUserDomainMask
                               appropriateForURL:nil create:YES error:nil];
            NSURL *home = [support URLByAppendingPathComponent:@"Adria" isDirectory:YES];
            if (!home || ![fs createDirectoryAtURL:home withIntermediateDirectories:YES attributes:nil error:nil]
                      || ![fs changeCurrentDirectoryPath:home.path]) return 0;
        }
        NSURL *exe = NSBundle.mainBundle.executableURL;
        NSData *path = [exe.path dataUsingEncoding:NSUTF8StringEncoding];
        if (!path.length || path.length > cap) return 0;
        memcpy(out, path.bytes, path.length);
        return (int32_t)path.length;
    }
}

// Blood's host ABI has only horizontal and vertical resize cursors.
void adria_resize_cursor(int32_t enabled) {
    if (@available(macOS 15.0, *)) {
        static NSCursor *diagonal, *previous;
        NSWindow *window = NSApp.mainWindow;
        if (enabled && window && NSApp.isActive && NSApp.keyWindow == window &&
            ((NSEvent.pressedMouseButtons & 1) || NSPointInRect(NSEvent.mouseLocation, window.frame))) {
            if (!diagonal) diagonal = [NSCursor frameResizeCursorFromPosition:NSCursorFrameResizePositionBottomRight
                                                                inDirections:NSCursorFrameResizeDirectionsAll];
            if (NSCursor.currentCursor != diagonal) {
                previous = NSCursor.currentCursor;
                [diagonal set];
            }
        } else if (previous) {
            // Another control or AppKit may already have taken over.
            if (NSCursor.currentCursor == diagonal) [previous set];
            previous = nil;
        }
    }
}

// The Metal view extends under the title bar. AppKit reports logical points.
float adria_titlebar_height(void) {
    NSWindow *window = NSApp.mainWindow ?: NSApp.keyWindow;
    NSButton *close = [window standardWindowButton:NSWindowCloseButton];
    if (!close.superview || (window.styleMask & NSWindowStyleMaskFullScreen)) return 52;
    NSRect rect = [close convertRect:close.bounds toView:nil];
    CGFloat center = NSHeight(window.frame) - NSMidY(rect);
    return center >= 20 && center <= 36 ? 2 * center : 52;
}

float adria_titlebar_left(void) {
    NSWindow *window = NSApp.mainWindow ?: NSApp.keyWindow;
    if (!window) return 88;
    if (window.styleMask & NSWindowStyleMaskFullScreen) return 0;
    NSButton *zoom = [window standardWindowButton:NSWindowZoomButton];
    if (!zoom.superview || !window.contentView) return 88;
    NSRect rect = [window.contentView convertRect:zoom.bounds fromView:zoom];
    return MAX(88, ceil(NSMaxX(rect)) + 14);
}

// Paths and media stay inside the native chooser. Only the chosen display
// name (or text explicitly applied in the editor) goes back to the scene.
int32_t adria_document(const uint8_t *kind, size_t kl, const uint8_t *value, size_t vl,
                       uint8_t *out, size_t cap) {
    @autoreleasepool {
        NSString *mode = [[NSString alloc] initWithBytes:kind length:kl encoding:NSUTF8StringEncoding];
        NSString *initial = [[NSString alloc] initWithBytes:value length:vl encoding:NSUTF8StringEncoding];
        NSString *result = nil;
        NSAlert *panel = [NSAlert new];
        if ([mode isEqual:@"map"]) {
            panel.messageText = @"Choose map center";
            panel.informativeText = @"Pan and zoom to choose coordinates. Apple Maps supplies map data.";
            MKMapView *map = [[MKMapView alloc] initWithFrame:NSMakeRect(0,0,560,350)];
            map.showsZoomControls = YES;
            NSArray<NSString *> *coordinates = [initial componentsSeparatedByString:@","];
            if (coordinates.count == 2) {
                CLLocationCoordinate2D center = CLLocationCoordinate2DMake(coordinates[0].doubleValue,coordinates[1].doubleValue);
                if (CLLocationCoordinate2DIsValid(center))
                    map.region = MKCoordinateRegionMakeWithDistance(center,10000,10000);
            }
            panel.accessoryView = map;
            [panel addButtonWithTitle:@"Use center"];
            [panel addButtonWithTitle:@"Cancel"];
            if (panel.runModal != NSAlertFirstButtonReturn) return -1;
            result = [NSString stringWithFormat:@"%.6f,%.6f",map.centerCoordinate.latitude,map.centerCoordinate.longitude];
        } else if ([mode isEqual:@"textarea"] || [mode isEqual:@"codeEditor"] || [mode isEqual:@"stateEditor"] || [mode isEqual:@"richText"]) {
            BOOL state = [mode isEqual:@"stateEditor"];
            panel.messageText = state ? @"Edit state" : ([mode isEqual:@"textarea"] ? @"Edit text" : @"Edit code");
            panel.informativeText = state
                ? @"Apply runs this page with the edited JSON object. State is included in OpenCode requests."
                : @"Apply adds this text to the canvas. It will be included in OpenCode requests.";
            NSScrollView *scroll = [[NSScrollView alloc] initWithFrame:NSMakeRect(0,0,520,310)];
            scroll.hasVerticalScroller = YES;
            NSTextView *editor = [[NSTextView alloc] initWithFrame:scroll.bounds];
            editor.richText = [mode isEqual:@"richText"];
            editor.importsGraphics = NO;
            editor.automaticQuoteSubstitutionEnabled = NO;
            editor.automaticDashSubstitutionEnabled = NO;
            editor.font = state || [mode isEqual:@"codeEditor"] ? [NSFont monospacedSystemFontOfSize:14 weight:NSFontWeightRegular] : [NSFont systemFontOfSize:15];
            editor.string = initial ?: @"";
            if (editor.richText) {
                panel.messageText = @"Edit formatted text";
                NSAttributedStringMarkdownParsingOptions *options = [NSAttributedStringMarkdownParsingOptions new];
                options.interpretedSyntax = NSAttributedStringMarkdownInterpretedSyntaxInlineOnlyPreservingWhitespace;
                NSAttributedString *rich = [[NSAttributedString alloc] initWithMarkdownString:editor.string options:options baseURL:nil error:nil];
                if (rich) {
                    editor.string = rich.string;
                    [rich enumerateAttribute:NSInlinePresentationIntentAttributeName inRange:NSMakeRange(0,rich.length) options:0 usingBlock:^(NSNumber *intent, NSRange range, BOOL *stop) {
                        NSFont *font = [NSFont systemFontOfSize:15];
                        if (intent.integerValue & NSInlinePresentationIntentStronglyEmphasized)
                            font = [NSFontManager.sharedFontManager convertFont:font toHaveTrait:NSBoldFontMask];
                        if (intent.integerValue & NSInlinePresentationIntentEmphasized)
                            font = [NSFontManager.sharedFontManager convertFont:font toHaveTrait:NSItalicFontMask];
                        [editor.textStorage addAttribute:NSFontAttributeName value:font range:range];
                    }];
                }
            }
            scroll.documentView = editor;
            panel.accessoryView = scroll;
            [panel addButtonWithTitle:@"Apply"];
            [panel addButtonWithTitle:@"Cancel"];
            panel.window.initialFirstResponder = editor;
            if (panel.runModal != NSAlertFirstButtonReturn) return -1;
            result = editor.string;
            if (editor.richText) {
                NSMutableString *md = [NSMutableString string];
                [editor.textStorage enumerateAttribute:NSFontAttributeName inRange:NSMakeRange(0,editor.string.length) options:0 usingBlock:^(NSFont *font, NSRange range, BOOL *stop) {
                    NSFontTraitMask traits = font ? [NSFontManager.sharedFontManager traitsOfFont:font] : 0;
                    NSString *bold = (traits & NSBoldFontMask) ? @"**" : @"";
                    NSString *italic = (traits & NSItalicFontMask) ? @"_" : @"";
                    [md appendFormat:@"%@%@%@%@%@",bold,italic,[editor.string substringWithRange:range],italic,bold];
                }];
                result = md;
            }
        } else {
            NSDictionary *types = @{@"image":UTTypeImage,@"gallery":UTTypeImage,@"compare":UTTypeImage,
                @"pdf":UTTypePDF,@"audio":UTTypeAudio,@"video":UTTypeMovie,@"attachment":UTTypeData};
            if (!types[mode]) return -1;
            NSOpenPanel *pick = NSOpenPanel.openPanel;
            pick.allowedContentTypes = @[types[mode]];
            pick.allowsMultipleSelection = [mode isEqual:@"gallery"] || [mode isEqual:@"compare"];
            pick.message = @"Choose local files. Only filenames can be added to the canvas.";
            if (pick.runModal != NSModalResponseOK) return -1;
            NSURL *url = pick.URLs.firstObject;
            if (!url.isFileURL) return -1;
            panel.messageText = url.lastPathComponent;
            panel.informativeText = @"Use name adds the filename to this canvas and future OpenCode requests.";
            AVPlayer *player = nil;
            NSRect frame = NSMakeRect(0,0,600,380);
            if ([mode isEqual:@"pdf"]) {
                PDFView *pdf = [[PDFView alloc] initWithFrame:frame];
                pdf.document = [[PDFDocument alloc] initWithURL:url];
                pdf.autoScales = YES;
                panel.accessoryView = pdf;
            } else if ([mode isEqual:@"audio"] || [mode isEqual:@"video"]) {
                AVPlayerView *view = [[AVPlayerView alloc] initWithFrame:frame];
                player = [AVPlayer playerWithURL:url];
                view.player = player;
                panel.accessoryView = view;
            } else if (![mode isEqual:@"attachment"]) {
                NSUInteger count = MIN(pick.URLs.count,[mode isEqual:@"compare"] ? 2 : 9);
                NSUInteger cols = MIN(count,3), rows = (count + cols - 1)/cols;
                NSView *grid = [[NSView alloc] initWithFrame:frame];
                NSMutableArray *names = [NSMutableArray array];
                for (NSUInteger j=0; j<count; j++) {
                    CGFloat w = frame.size.width / cols, h = frame.size.height / rows;
                    NSImageView *thumb = [[NSImageView alloc] initWithFrame:NSMakeRect((j%cols)*w,(rows-1-j/cols)*h,w-4,h-4)];
                    thumb.imageScaling = NSImageScaleProportionallyUpOrDown;
                    thumb.image = [[NSImage alloc] initWithContentsOfURL:pick.URLs[j]];
                    [grid addSubview:thumb];
                    [names addObject:pick.URLs[j].lastPathComponent];
                }
                panel.accessoryView = grid;
                result = [names componentsJoinedByString:@", "];
            }
            [panel addButtonWithTitle:@"Use name"];
            [panel addButtonWithTitle:@"Cancel"];
            NSModalResponse response = panel.runModal;
            [player pause];
            if (response != NSAlertFirstButtonReturn) return -1;
            if (!result) result = url.lastPathComponent;
        }
        NSData *bytes = [result dataUsingEncoding:NSUTF8StringEncoding];
        if (!bytes || bytes.length > cap) return -2;
        [bytes getBytes:out length:bytes.length];
        return (int32_t)bytes.length;
    }
}

// Blood's desktop event wire has no magnification event. Accumulate only
// gestures delivered to this application's own window, on its main thread.
float adria_pinch(void) {
    static id monitor;
    static float scale = 1;
    if (!monitor) {
        monitor = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskMagnify
            handler:^NSEvent *(NSEvent *event) {
                if (event.window == NSApp.keyWindow)
                    scale *= MAX(0.1, 1 + event.magnification);
                return event;
            }];
    }
    float result = scale;
    scale = 1;
    return result;
}
