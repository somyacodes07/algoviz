// Appended after the user's compilation unit so javac's line numbers stay intact.
export const javaTrace = (limit: number) => String.raw`
final class __AlgoViz {
  private static int count, size;
  static String[] arguments(String[] args) {
    return args != null && args.length==2 && "-cp".equals(args[0]) && "/app".equals(args[1])
      ? new String[0] : args;
  }
  private static String quote(String s) {
    StringBuilder b = new StringBuilder("\"");
    for (int i=0; i<s.length() && i<512; i++) {
      char c=s.charAt(i);
      if (c=='"' || c=='\\') b.append('\\').append(c);
      else if(c<32) b.append(String.format("\\u%04x",(int)c));
      else b.append(c);
    }
    if(s.length()>512) b.append("…");
    return b.append('"').toString();
  }
  private static int remaining;
  private static String json(Object v, int depth, java.util.IdentityHashMap<Object,Boolean> path) {
    if (v==null) return "null";
    if (--remaining<0 || depth>8) return quote("…");
    Class<?> t=v.getClass();
    if (v instanceof String || v instanceof Character) return quote(String.valueOf(v));
    if (v instanceof Enum<?> e) return quote(e.name());
    if (v instanceof Boolean || (v instanceof Number && t.getName().startsWith("java."))) {
      String s=v.toString();
      return s.matches("-?[0-9]+(\\.[0-9]+)?([eE][+-]?[0-9]+)?|true|false") ? s : quote(s);
    }
    if(path.put(v,true)!=null) return quote("[Circular]");
    try {
      if(t.isArray() || (v instanceof java.util.Collection && t.getName().startsWith("java.util."))) {
        java.util.StringJoiner a=new java.util.StringJoiner(",","[","]");
        if(t.isArray()) {
          int n=java.lang.reflect.Array.getLength(v);
          for(int i=0;i<n && remaining>0;i++) a.add(json(java.lang.reflect.Array.get(v,i),depth+1,path));
        } else for(Object x:(java.util.Collection<?>)v) {
          if(remaining<=0) break;
          a.add(json(x,depth+1,path));
        }
        return a.toString();
      }
      java.util.StringJoiner obj=new java.util.StringJoiner(",","{","}");
      if(v instanceof java.util.Map<?,?> m && t.getName().startsWith("java.util.")) {
        for(var entry:m.entrySet()) {
          if(remaining<=0) break;
          Object key=entry.getKey();
          String label=key==null || key.getClass().getName().startsWith("java.lang.") ? String.valueOf(key) : key.getClass().getSimpleName();
          obj.add(quote(label)+":"+json(entry.getValue(),depth+1,path));
        }
      } else if(v instanceof StringBuilder || v instanceof StringBuffer) return quote(v.toString());
      else if(t.getClassLoader()==null) return quote(t.getSimpleName());
      else for(Class<?> c=t;c!=null && c.getClassLoader()!=null;c=c.getSuperclass()) {
        for(var f:c.getDeclaredFields()) {
          if(remaining<=0) break;
          if(!java.lang.reflect.Modifier.isStatic(f.getModifiers()) && !f.isSynthetic() && f.trySetAccessible())
            obj.add(quote(f.getName())+":"+json(f.get(v),depth+1,path));
        }
      }
      return obj.toString();
    } catch(Exception ignored) { return quote(t.getSimpleName()); }
    finally { path.remove(v); }
  }
  static synchronized void step(int entry,Object... pairs) {
    if(++count>${limit} || size>450000) {
      System.err.println("AlgoViz trace limit reached. Try a smaller input.");
      System.exit(1);
    }
    StackTraceElement[] frames=new Throwable().getStackTrace();
    java.util.StringJoiner stack=new java.util.StringJoiner(",","[","]");
    for(int i=frames.length-1;i>=1;i--) {
      if("example.java".equals(frames[i].getFileName()) || i==1) stack.add(quote(frames[i].getMethodName()));
    }
    java.util.StringJoiner vars=new java.util.StringJoiner(",","{","}");
    for(int i=0;i<pairs.length;i+=2) {
      remaining=256;
      vars.add(quote((String)pairs[i])+":"+json(pairs[i+1],0,new java.util.IdentityHashMap<>()));
    }
    String record="__AVJ__["+frames[1].getLineNumber()+","+stack+","+vars+","+entry+"]";
    size+=record.length();
    System.out.println(record);
  }
}
`;
